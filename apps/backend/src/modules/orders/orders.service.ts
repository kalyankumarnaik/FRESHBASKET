import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DiscountType,
  InventoryMovementType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { EventsGateway } from '../../realtime/events.gateway';
import { NotificationQueueService } from '../../queues/notification-queue.service';

/**
 * Orchestrates order creation with FEFO (First Expired, First Out) batch stock
 * reservation inside PostgreSQL transactions to prevent overselling under
 * concurrent checkout requests, plus cancellations and lifecycle transitions.
 */
@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventsGateway,
    private readonly notifications: NotificationQueueService,
  ) {}

  /** Generates a human-readable order number scoped to the current calendar year. */
  private generateOrderNumber(): string {
    const year = new Date().getFullYear();
    const rand = crypto.randomInt(10000, 99999);
    return `FB-${year}-${rand}`;
  }

  /** Generates a 4-digit delivery confirmation OTP using a CSPRNG. */
  private generateOtp(): string {
    return String(crypto.randomInt(1000, 9999));
  }

  /**
   * Executes transaction-safe checkout: resolves the city warehouse, validates
   * minimum order & coupon rules, atomically reserves FEFO batches, logs
   * immutable InventoryMovement entries, creates payment rows, and clears cart.
   */
  async checkout(
    userId: string,
    input: {
      addressId: string;
      paymentMethod: PaymentMethod;
      deliveryInstructions?: string;
      couponCode?: string;
      slotLabel?: string;
    },
  ) {
    if (input.paymentMethod === PaymentMethod.COD && process.env.COD_ENABLED === 'false') {
      throw new BadRequestException('Cash on delivery is currently disabled');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({
        where: { id: input.addressId, userId },
        include: { city: true },
      });
      if (!address) throw new NotFoundException('Delivery address not found');

      // Resolve service zone & warehouse
      const zone = await tx.deliveryZone.findFirst({
        where: { cityId: address.cityId, pincode: address.pincode, isServiceable: true },
        include: { warehouse: true },
      });
      const warehouse =
        zone?.warehouse ??
        (await tx.warehouse.findFirst({ where: { cityId: address.cityId, isActive: true } }));

      if (!warehouse) {
        throw new BadRequestException('No active fulfilment hub currently serves this pincode');
      }

      const cart = await tx.cart.findUnique({
        where: { userId },
        include: {
          items: {
            include: {
              product: { include: { images: { where: { isPrimary: true }, take: 1 } } },
              variant: true,
            },
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        throw new BadRequestException('Your cart is empty');
      }

      const subtotal = cart.items.reduce(
        (sum, item) => sum + Number(item.variant.price) * item.quantity,
        0,
      );
      const productDiscount = cart.items.reduce(
        (sum, item) =>
          sum + Math.max(0, Number(item.variant.originalPrice) - Number(item.variant.price)) * item.quantity,
        0,
      );

      if (subtotal < Number(address.city.minOrderValue)) {
        throw new BadRequestException(
          `Minimum order value for ${address.city.name} is ₹${Number(address.city.minOrderValue)}`,
        );
      }

      let deliveryFee =
        subtotal >= Number(address.city.freeDeliveryAbove)
          ? 0
          : Number(address.city.baseDeliveryFee);

      const appliedCouponCode = (input.couponCode || cart.couponCode || '').trim().toUpperCase();
      let couponDiscount = 0;
      let couponRecordId: string | null = null;

      if (appliedCouponCode) {
        const coupon = await tx.coupon.findUnique({ where: { code: appliedCouponCode } });
        if (
          !coupon ||
          !coupon.isActive ||
          coupon.validUntil < new Date() ||
          subtotal < Number(coupon.minOrderValue)
        ) {
          throw new BadRequestException(`Coupon ${appliedCouponCode} is not eligible for this order`);
        }
        couponRecordId = coupon.id;
        if (coupon.discountType === DiscountType.FIXED) {
          couponDiscount = Number(coupon.discountValue);
        } else if (coupon.discountType === DiscountType.PERCENTAGE) {
          couponDiscount = Math.round((subtotal * Number(coupon.discountValue)) / 100);
          if (coupon.maxDiscount) {
            couponDiscount = Math.min(couponDiscount, Number(coupon.maxDiscount));
          }
        } else if (coupon.discountType === DiscountType.FREE_DELIVERY) {
          deliveryFee = 0;
        }
      }

      const taxRate = Number(address.city.taxRatePercent);
      const taxAmount = Math.round(((subtotal - couponDiscount) * taxRate) / 100);
      const grandTotal = Math.max(0, subtotal - couponDiscount + deliveryFee + taxAmount);

      const orderNumber = this.generateOrderNumber();
      const deliveryOtp = this.generateOtp();
      const initialStatus =
        input.paymentMethod === PaymentMethod.COD
          ? OrderStatus.ORDER_ACCEPTED
          : OrderStatus.ORDER_PLACED;

      // FEFO stock reservation per item inside transaction
      const reservedItems: Array<{
        productId: string;
        variantId: string;
        batchId: string;
        productName: string;
        variantLabel: string;
        imageUrl: string;
        quantity: number;
        unitPrice: number;
        originalUnitPrice: number;
        requestedWeightGrams: number;
        lineTotal: number;
      }> = [];

      for (const item of cart.items) {
        const batches = await tx.inventoryBatch.findMany({
          where: {
            warehouseId: warehouse.id,
            variantId: item.variantId,
            isActive: true,
            availableQty: { gt: 0 },
          },
          orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
        });

        let remaining = item.quantity;
        let primaryBatchId: string | null = null;

        for (const batch of batches) {
          if (remaining <= 0) break;
          const allocate = Math.min(batch.availableQty, remaining);

          // Atomic conditional update prevents overselling under concurrency
          const updated = await tx.inventoryBatch.updateMany({
            where: {
              id: batch.id,
              availableQty: { gte: allocate },
            },
            data: {
              availableQty: { decrement: allocate },
              reservedQty: { increment: allocate },
            },
          });

          if (updated.count === 0) {
            throw new BadRequestException(
              `Stock changed while reserving ${item.product.name}. Please retry.`,
            );
          }

          await tx.inventoryMovement.create({
            data: {
              warehouseId: warehouse.id,
              variantId: item.variantId,
              batchId: batch.id,
              type: InventoryMovementType.ORDER_RESERVE,
              quantityDelta: -allocate,
              balanceAfter: batch.availableQty - allocate,
              reason: `Reserved for order ${orderNumber}`,
              referenceType: 'ORDER',
              referenceCode: orderNumber,
              actorId: userId,
            },
          });

          if (!primaryBatchId) primaryBatchId = batch.id;
          remaining -= allocate;
        }

        if (remaining > 0) {
          throw new BadRequestException(
            `Insufficient stock for ${item.product.name} (${item.variant.label}) at ${warehouse.name}`,
          );
        }

        reservedItems.push({
          productId: item.productId,
          variantId: item.variantId,
          batchId: primaryBatchId!,
          productName: item.product.name,
          variantLabel: item.variant.label,
          imageUrl: item.product.images[0]?.url ?? '/images/categories/fresh-vegetables.jpg',
          quantity: item.quantity,
          unitPrice: Number(item.variant.price),
          originalUnitPrice: Number(item.variant.originalPrice),
          requestedWeightGrams: item.variant.weightGrams * item.quantity,
          lineTotal: Number(item.variant.price) * item.quantity,
        });
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          cityId: address.cityId,
          warehouseId: warehouse.id,
          addressId: address.id,
          status: initialStatus,
          paymentMethod: input.paymentMethod,
          paymentStatus: PaymentStatus.PENDING,
          subtotal,
          productDiscount,
          couponCode: couponRecordId ? appliedCouponCode : null,
          couponDiscount,
          deliveryFee,
          taxAmount,
          grandTotal,
          deliveryInstructions: input.deliveryInstructions,
          slotLabel: input.slotLabel ?? 'Express (10–30 mins)',
          estimatedMinutes: Math.round(
            (address.city.estimatedMinMinutes + address.city.estimatedMaxMinutes) / 2,
          ),
          deliveryOtp,
          items: { create: reservedItems },
          statusHistory: {
            create: [
              {
                status: OrderStatus.ORDER_PLACED,
                note: 'Order submitted by customer',
                actorId: userId,
                actorRole: UserRole.CUSTOMER,
              },
              ...(initialStatus === OrderStatus.ORDER_ACCEPTED
                ? [
                    {
                      status: OrderStatus.ORDER_ACCEPTED,
                      note: `Routed to ${warehouse.name} (COD)`,
                      actorRole: 'SYSTEM',
                    },
                  ]
                : []),
            ],
          },
        },
        include: { items: true, warehouse: true, city: true, address: true },
      });

      if (couponRecordId) {
        await tx.couponRedemption.create({
          data: {
            couponId: couponRecordId,
            userId,
            orderId: order.id,
            discountAmount: couponDiscount,
          },
        });
        await tx.coupon.update({
          where: { id: couponRecordId },
          data: { usedCount: { increment: 1 } },
        });
      }

      await tx.payment.create({
        data: {
          orderId: order.id,
          method: input.paymentMethod,
          status: PaymentStatus.PENDING,
          amount: grandTotal,
        },
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });

      return order;
    });

    this.events.emitNewWarehouseOrder({
      orderId: result.id,
      orderNumber: result.orderNumber,
      warehouseId: result.warehouseId,
      itemCount: result.items.length,
    });

    await this.notifications.dispatch({
      userId,
      type: 'ORDER_PLACED',
      title: `Order ${result.orderNumber} placed`,
      message: `Your fresh produce order is routed to ${result.warehouse.name}.`,
    });

    return {
      ...result,
      subtotal: Number(result.subtotal),
      productDiscount: Number(result.productDiscount),
      couponDiscount: Number(result.couponDiscount),
      deliveryFee: Number(result.deliveryFee),
      taxAmount: Number(result.taxAmount),
      grandTotal: Number(result.grandTotal),
    };
  }

  async listMyOrders(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: {
        items: true,
        warehouse: { select: { name: true, code: true } },
        city: { select: { name: true } },
        delivery: { select: { status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((o) => ({
      ...o,
      subtotal: Number(o.subtotal),
      grandTotal: Number(o.grandTotal),
      deliveryFee: Number(o.deliveryFee),
    }));
  }

  async getOrderDetail(orderId: string, userId: string, role: UserRole) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        address: true,
        city: true,
        warehouse: true,
        payments: true,
        refunds: true,
        delivery: {
          include: {
            rider: {
              include: { user: { select: { fullName: true, phone: true } } },
            },
          },
        },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    const isStaff = role !== UserRole.CUSTOMER;
    if (!isStaff && order.userId !== userId) {
      throw new ForbiddenException('You do not have access to this order');
    }

    return {
      ...order,
      subtotal: Number(order.subtotal),
      productDiscount: Number(order.productDiscount),
      couponDiscount: Number(order.couponDiscount),
      deliveryFee: Number(order.deliveryFee),
      taxAmount: Number(order.taxAmount),
      weightAdjustment: Number(order.weightAdjustment),
      grandTotal: Number(order.grandTotal),
    };
  }

  async cancelOrder(orderId: string, userId: string, role: UserRole, reason?: string) {
    const cancellable: OrderStatus[] = [
      OrderStatus.ORDER_PLACED,
      OrderStatus.PAYMENT_CONFIRMED,
      OrderStatus.ORDER_ACCEPTED,
    ];

    const updated = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      if (!order) throw new NotFoundException('Order not found');
      if (role === UserRole.CUSTOMER && order.userId !== userId) {
        throw new ForbiddenException('Cannot cancel another customer order');
      }
      if (!cancellable.includes(order.status) && role === UserRole.CUSTOMER) {
        throw new BadRequestException(
          'Order is already being packed or out for delivery and cannot be cancelled',
        );
      }
      if (order.status === OrderStatus.CANCELLED) {
        throw new BadRequestException('Order is already cancelled');
      }

      // Release reserved stock back to batches
      for (const item of order.items) {
        if (!item.batchId) continue;
        const batch = await tx.inventoryBatch.findUnique({ where: { id: item.batchId } });
        if (batch && batch.reservedQty >= item.quantity) {
          await tx.inventoryBatch.update({
            where: { id: batch.id },
            data: {
              reservedQty: { decrement: item.quantity },
              availableQty: { increment: item.quantity },
            },
          });
          await tx.inventoryMovement.create({
            data: {
              warehouseId: order.warehouseId,
              variantId: item.variantId,
              batchId: batch.id,
              type: InventoryMovementType.ORDER_RELEASE,
              quantityDelta: item.quantity,
              balanceAfter: batch.availableQty + item.quantity,
              reason: `Released from cancelled order ${order.orderNumber}`,
              referenceType: 'ORDER_CANCEL',
              referenceCode: order.orderNumber,
              actorId: userId,
            },
          });
        }
      }

      const next = await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.CANCELLED,
          cancelReason: reason ?? 'Cancelled by user',
          cancelledAt: new Date(),
          statusHistory: {
            create: {
              status: OrderStatus.CANCELLED,
              note: reason ?? 'Order cancelled; reserved inventory released.',
              actorId: userId,
              actorRole: role,
            },
          },
        },
      });
      return next;
    });

    this.events.emitOrderUpdated({
      orderId: updated.id,
      orderNumber: updated.orderNumber,
      status: OrderStatus.CANCELLED,
      warehouseId: updated.warehouseId,
      note: updated.cancelReason ?? undefined,
    });

    return updated;
  }

  async updateStatus(
    orderId: string,
    status: OrderStatus,
    actorId: string,
    actorRole: UserRole,
    note?: string,
  ) {
    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status,
        ...(status === OrderStatus.PACKED ? { packedAt: new Date() } : {}),
        ...(status === OrderStatus.DELIVERED ? { deliveredAt: new Date() } : {}),
        statusHistory: {
          create: {
            status,
            note: note ?? `Status updated to ${status}`,
            actorId,
            actorRole,
          },
        },
      },
    });

    this.events.emitOrderUpdated({
      orderId: updated.id,
      orderNumber: updated.orderNumber,
      status,
      warehouseId: updated.warehouseId,
      note,
    });

    return updated;
  }

  async listAllOrders(status?: OrderStatus, warehouseId?: string) {
    const orders = await this.prisma.order.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(warehouseId ? { warehouseId } : {}),
      },
      include: {
        user: { select: { fullName: true, email: true, phone: true } },
        warehouse: { select: { name: true, code: true } },
        city: { select: { name: true } },
        items: true,
        delivery: {
          include: { rider: { include: { user: { select: { fullName: true } } } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return orders.map((o) => ({
      ...o,
      subtotal: Number(o.subtotal),
      grandTotal: Number(o.grandTotal),
      deliveryFee: Number(o.deliveryFee),
    }));
  }
}

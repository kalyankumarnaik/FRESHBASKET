import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DiscountType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Persistent customer shopping cart service enforcing live batch stock limits,
 * city-specific delivery thresholds, tax calculations, and coupon validation.
 */
@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  /** Fetches the user's cart or provisions an empty one if absent. */
  private async ensureCart(userId: string) {
    let cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      cart = await this.prisma.cart.create({ data: { userId } });
    }
    return cart;
  }

  async getCart(userId: string, citySlug?: string) {
    const cart = await this.ensureCart(userId);
    const city = citySlug
      ? await this.prisma.city.findUnique({ where: { slug: citySlug } })
      : await this.prisma.city.findFirst({ where: { isActive: true }, orderBy: { name: 'asc' } });

    const cityWarehouseIds = city
      ? (
          await this.prisma.warehouse.findMany({
            where: { cityId: city.id, isActive: true },
            select: { id: true },
          })
        ).map((w) => w.id)
      : [];

    const items = await this.prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: {
        product: {
          include: { images: { where: { isPrimary: true }, take: 1 } },
        },
        variant: {
          include: {
            inventoryBatches: {
              where: {
                isActive: true,
                ...(cityWarehouseIds.length > 0 ? { warehouseId: { in: cityWarehouseIds } } : {}),
              },
              select: { availableQty: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const mapped = items.map((item) => {
      const unitPrice = Number(item.variant.price);
      const originalUnitPrice = Number(item.variant.originalPrice);
      const availableStock = item.variant.inventoryBatches.reduce(
        (sum, b) => sum + b.availableQty,
        0,
      );
      return {
        id: item.id,
        productId: item.productId,
        productName: item.product.name,
        productSlug: item.product.slug,
        imageUrl: item.product.images[0]?.url ?? '/images/categories/fresh-vegetables.jpg',
        variantId: item.variantId,
        variantLabel: item.variant.label,
        weightGrams: item.variant.weightGrams,
        quantity: item.quantity,
        unitPrice,
        originalUnitPrice,
        lineTotal: unitPrice * item.quantity,
        availableStock,
        isWeightedProduce: item.variant.isWeightedProduce,
      };
    });

    const subtotal = mapped.reduce((sum, i) => sum + i.lineTotal, 0);
    const productDiscount = mapped.reduce(
      (sum, i) => sum + Math.max(0, i.originalUnitPrice - i.unitPrice) * i.quantity,
      0,
    );
    const itemCount = mapped.reduce((sum, i) => sum + i.quantity, 0);

    const baseFee = city ? Number(city.baseDeliveryFee) : 25;
    const freeThreshold = city ? Number(city.freeDeliveryAbove) : 299;
    let deliveryFee = subtotal === 0 || subtotal >= freeThreshold ? 0 : baseFee;

    let couponDiscount = 0;
    let appliedCoupon: string | null = null;
    if (cart.couponCode && subtotal > 0) {
      const coupon = await this.prisma.coupon.findUnique({ where: { code: cart.couponCode } });
      if (
        coupon &&
        coupon.isActive &&
        coupon.validUntil > new Date() &&
        subtotal >= Number(coupon.minOrderValue)
      ) {
        appliedCoupon = coupon.code;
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
    }

    const taxRate = city ? Number(city.taxRatePercent) : 0;
    const taxAmount = Math.round(((subtotal - couponDiscount) * taxRate) / 100);
    const grandTotal = Math.max(0, subtotal - couponDiscount + deliveryFee + taxAmount);

    return {
      id: cart.id,
      items: mapped,
      itemCount,
      subtotal,
      productDiscount,
      couponCode: appliedCoupon,
      couponDiscount,
      deliveryFee,
      taxAmount,
      grandTotal,
      freeDeliveryRemaining: Math.max(0, freeThreshold - subtotal),
    };
  }

  async addItem(
    userId: string,
    input: { productId: string; variantId: string; quantity: number },
    citySlug?: string,
  ) {
    const cart = await this.ensureCart(userId);
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: input.variantId },
      include: { inventoryBatches: { where: { isActive: true }, select: { availableQty: true } } },
    });
    if (!variant || variant.productId !== input.productId || !variant.isActive) {
      throw new NotFoundException('Product variant not found');
    }

    const totalStock = variant.inventoryBatches.reduce((sum, b) => sum + b.availableQty, 0);
    const existing = await this.prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId: input.variantId } },
    });

    const newQty = (existing?.quantity ?? 0) + input.quantity;
    if (newQty > totalStock) {
      throw new BadRequestException(`Only ${totalStock} units currently available in stock`);
    }

    if (existing) {
      await this.prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: newQty },
      });
    } else {
      await this.prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: input.productId,
          variantId: input.variantId,
          quantity: input.quantity,
        },
      });
    }

    return this.getCart(userId, citySlug);
  }

  async updateItem(userId: string, itemId: string, quantity: number, citySlug?: string) {
    const cart = await this.ensureCart(userId);
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
      include: {
        variant: {
          include: { inventoryBatches: { where: { isActive: true }, select: { availableQty: true } } },
        },
      },
    });
    if (!item) throw new NotFoundException('Cart item not found');

    if (quantity <= 0) {
      await this.prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      const totalStock = item.variant.inventoryBatches.reduce((sum, b) => sum + b.availableQty, 0);
      if (quantity > totalStock) {
        throw new BadRequestException(`Only ${totalStock} units available`);
      }
      await this.prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
    }

    return this.getCart(userId, citySlug);
  }

  async applyCoupon(userId: string, code: string, citySlug?: string) {
    const cart = await this.ensureCart(userId);
    const normalized = code.trim().toUpperCase();
    const coupon = await this.prisma.coupon.findUnique({ where: { code: normalized } });
    if (!coupon || !coupon.isActive || coupon.validUntil < new Date()) {
      throw new BadRequestException('Invalid or expired coupon code');
    }

    const summary = await this.getCart(userId, citySlug);
    if (summary.subtotal < Number(coupon.minOrderValue)) {
      throw new BadRequestException(
        `Add ₹${Number(coupon.minOrderValue) - summary.subtotal} more to apply ${normalized}`,
      );
    }

    await this.prisma.cart.update({ where: { id: cart.id }, data: { couponCode: normalized } });
    return this.getCart(userId, citySlug);
  }

  async removeCoupon(userId: string, citySlug?: string) {
    const cart = await this.ensureCart(userId);
    await this.prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    return this.getCart(userId, citySlug);
  }

  async clearCart(userId: string) {
    const cart = await this.ensureCart(userId);
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    await this.prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    return { cleared: true };
  }
}

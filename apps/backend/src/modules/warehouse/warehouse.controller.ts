import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InventoryMovementType, OrderStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { EventsGateway } from '../../realtime/events.gateway';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('Warehouse Operations')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Roles(UserRole.ADMIN, UserRole.WAREHOUSE_MANAGER, UserRole.PICKER)
@Controller('warehouse')
export class WarehouseController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventsGateway,
  ) {}

  @Get('warehouses')
  listWarehouses() {
    return this.prisma.warehouse.findMany({
      include: { city: { select: { name: true, slug: true } } },
      orderBy: { code: 'asc' },
    });
  }

  @Get('queue')
  async getQueue(@Query('warehouseId') warehouseId?: string) {
    const activeStatuses: OrderStatus[] = [
      OrderStatus.PAYMENT_CONFIRMED,
      OrderStatus.ORDER_ACCEPTED,
      OrderStatus.PICKING_IN_PROGRESS,
      OrderStatus.QUALITY_CHECK,
      OrderStatus.PACKED,
    ];
    const orders = await this.prisma.order.findMany({
      where: {
        status: { in: activeStatuses },
        ...(warehouseId ? { warehouseId } : {}),
      },
      include: {
        items: true,
        warehouse: { select: { name: true, code: true } },
        user: { select: { fullName: true } },
        delivery: { include: { rider: { include: { user: { select: { fullName: true } } } } } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return orders.map((o) => ({ ...o, grandTotal: Number(o.grandTotal) }));
  }

  @Post('orders/:orderId/start-picking')
  async startPicking(
    @Param('orderId') orderId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const order = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.PICKING_IN_PROGRESS,
        pickerId: user.id,
        statusHistory: {
          create: {
            status: OrderStatus.PICKING_IN_PROGRESS,
            note: `Picking started by ${user.fullName}`,
            actorId: user.id,
            actorRole: user.role,
          },
        },
      },
    });
    this.events.emitOrderUpdated({
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: OrderStatus.PICKING_IN_PROGRESS,
      warehouseId: order.warehouseId,
    });
    return order;
  }

  @Patch('order-items/:itemId/pick')
  async confirmItemPick(
    @Param('itemId') itemId: string,
    @Body()
    body: {
      isPicked?: boolean;
      qualityChecked?: boolean;
      actualWeightGrams?: number;
      qualityNotes?: string;
    },
  ) {
    const item = await this.prisma.orderItem.findUnique({ where: { id: itemId } });
    if (!item) throw new NotFoundException('Order item not found');

    const updated = await this.prisma.orderItem.update({
      where: { id: itemId },
      data: {
        isPicked: body.isPicked ?? item.isPicked,
        qualityChecked: body.qualityChecked ?? item.qualityChecked,
        actualWeightGrams: body.actualWeightGrams ?? item.actualWeightGrams ?? item.requestedWeightGrams,
        qualityNotes: body.qualityNotes ?? item.qualityNotes,
      },
    });

    return updated;
  }

  @Post('orders/:orderId/pack')
  async packOrder(
    @Param('orderId') orderId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const order = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      if (!existing) throw new NotFoundException('Order not found');

      // Deduct reserved stock on packing completion
      for (const item of existing.items) {
        if (!item.batchId) continue;
        const batch = await tx.inventoryBatch.findUnique({ where: { id: item.batchId } });
        if (batch && batch.reservedQty >= item.quantity) {
          await tx.inventoryBatch.update({
            where: { id: batch.id },
            data: { reservedQty: { decrement: item.quantity } },
          });
          await tx.inventoryMovement.create({
            data: {
              warehouseId: existing.warehouseId,
              variantId: item.variantId,
              batchId: batch.id,
              type: InventoryMovementType.ORDER_DEDUCT,
              quantityDelta: 0,
              balanceAfter: batch.availableQty,
              reason: `Dispatched from reserved stock for ${existing.orderNumber}`,
              referenceType: 'ORDER_PACK',
              referenceCode: existing.orderNumber,
              actorId: user.id,
            },
          });
        }
      }

      // Compute weighted produce adjustment delta for transparency
      let weightAdjustment = 0;
      for (const item of existing.items) {
        if (item.actualWeightGrams && item.requestedWeightGrams > 0) {
          const ratio = item.actualWeightGrams / item.requestedWeightGrams;
          const clampedRatio = Math.max(0.85, Math.min(1.15, ratio));
          const delta = Math.round(Number(item.lineTotal) * (clampedRatio - 1));
          weightAdjustment += delta;
        }
      }

      return tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.PACKED,
          packedAt: new Date(),
          weightAdjustment,
          statusHistory: {
            create: {
              status: OrderStatus.PACKED,
              note: 'Quality verified and sealed for rider pickup.',
              actorId: user.id,
              actorRole: user.role,
            },
          },
        },
      });
    });

    this.events.emitOrderUpdated({
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: OrderStatus.PACKED,
      warehouseId: order.warehouseId,
    });

    return order;
  }

  @Post('orders/:orderId/assign-rider')
  async assignRider(
    @Param('orderId') orderId: string,
    @Body() body: { riderId?: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { warehouse: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    const rider = body.riderId
      ? await this.prisma.rider.findUnique({ where: { id: body.riderId } })
      : await this.prisma.rider.findFirst({
          where: { warehouseId: order.warehouseId, isOnline: true, isAvailable: true },
        });

    if (!rider) {
      throw new BadRequestException('No available online rider found for this hub');
    }

    const delivery = await this.prisma.$transaction(async (tx) => {
      const created = await tx.delivery.upsert({
        where: { orderId: order.id },
        update: { riderId: rider.id, status: 'ASSIGNED' },
        create: {
          orderId: order.id,
          riderId: rider.id,
          status: 'ASSIGNED',
          riderPayout: 35,
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.RIDER_ASSIGNED,
          statusHistory: {
            create: {
              status: OrderStatus.RIDER_ASSIGNED,
              note: 'Rider assigned for pickup',
              actorId: user.id,
              actorRole: user.role,
            },
          },
        },
      });
      return created;
    });

    this.events.emitRiderAssigned({
      orderId: order.id,
      orderNumber: order.orderNumber,
      riderId: rider.id,
      deliveryId: delivery.id,
      warehouseName: order.warehouse.name,
    });

    return delivery;
  }
}

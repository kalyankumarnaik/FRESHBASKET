import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DeliveryStatus, OrderStatus, PaymentMethod, PaymentStatus, UserRole } from '@prisma/client';
import { deliveryOtpSchema } from '@freshbasket/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { EventsGateway } from '../../realtime/events.gateway';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('Riders & Delivery')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Roles(UserRole.RIDER, UserRole.ADMIN, UserRole.WAREHOUSE_MANAGER)
@Controller('riders')
export class RidersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventsGateway,
  ) {}

  @Get('list')
  @Roles(UserRole.ADMIN, UserRole.WAREHOUSE_MANAGER)
  listAllRiders() {
    return this.prisma.rider.findMany({
      include: {
        user: { select: { fullName: true, phone: true, email: true } },
        warehouse: { select: { name: true, code: true } },
        city: { select: { name: true } },
      },
    });
  }

  @Get('me')
  async myProfile(@CurrentUser() user: AuthenticatedUser) {
    const rider = await this.prisma.rider.findUnique({
      where: { userId: user.id },
      include: {
        warehouse: true,
        city: true,
        deliveries: {
          include: {
            order: {
              include: {
                address: true,
                user: { select: { fullName: true, phone: true } },
                items: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 30,
        },
      },
    });
    if (!rider) throw new NotFoundException('Rider profile not found for this account');
    return {
      ...rider,
      totalEarnings: Number(rider.totalEarnings),
      rating: Number(rider.rating),
      deliveries: rider.deliveries.map((d) => ({
        ...d,
        riderPayout: Number(d.riderPayout),
        order: { ...d.order, grandTotal: Number(d.order.grandTotal) },
      })),
    };
  }

  @Patch('availability')
  async setAvailability(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { isOnline?: boolean; isAvailable?: boolean; locationOptIn?: boolean },
  ) {
    const rider = await this.prisma.rider.findUnique({ where: { userId: user.id } });
    if (!rider) throw new NotFoundException('Rider profile not found');
    return this.prisma.rider.update({
      where: { id: rider.id },
      data: {
        isOnline: body.isOnline ?? rider.isOnline,
        isAvailable: body.isAvailable ?? rider.isAvailable,
        locationOptIn: body.locationOptIn ?? rider.locationOptIn,
      },
    });
  }

  @Patch('location')
  async updateLocation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { latitude: number; longitude: number },
  ) {
    const rider = await this.prisma.rider.findUnique({ where: { userId: user.id } });
    if (!rider) throw new NotFoundException('Rider profile not found');
    if (!rider.locationOptIn || !rider.isOnline) {
      throw new BadRequestException(
        'Location updates require rider online status and explicit location permission opt-in.',
      );
    }
    return this.prisma.rider.update({
      where: { id: rider.id },
      data: {
        lastLatitude: body.latitude,
        lastLongitude: body.longitude,
        lastLocationAt: new Date(),
      },
    });
  }

  @Post('deliveries/:deliveryId/pickup')
  async pickupDelivery(
    @Param('deliveryId') deliveryId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const delivery = await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: {
        status: DeliveryStatus.IN_TRANSIT,
        pickedUpAt: new Date(),
        startedAt: new Date(),
      },
      include: { order: true },
    });

    await this.prisma.order.update({
      where: { id: delivery.orderId },
      data: {
        status: OrderStatus.OUT_FOR_DELIVERY,
        statusHistory: {
          create: {
            status: OrderStatus.OUT_FOR_DELIVERY,
            note: 'Order picked up from hub and out for delivery',
            actorId: user.id,
            actorRole: user.role,
          },
        },
      },
    });

    this.events.emitOrderUpdated({
      orderId: delivery.orderId,
      orderNumber: delivery.order.orderNumber,
      status: OrderStatus.OUT_FOR_DELIVERY,
      warehouseId: delivery.order.warehouseId,
    });

    return delivery;
  }

  @Post('deliveries/:deliveryId/complete')
  async completeDelivery(
    @Param('deliveryId') deliveryId: string,
    @Body() body: unknown,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const parsed = deliveryOtpSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }

    const delivery = await this.prisma.delivery.findUnique({
      where: { id: deliveryId },
      include: { order: true, rider: true },
    });
    if (!delivery) throw new NotFoundException('Delivery record not found');

    if (delivery.order.deliveryOtp && delivery.order.deliveryOtp !== parsed.data.otp) {
      throw new BadRequestException('Incorrect delivery OTP. Ask the customer to check their order page.');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.delivery.update({
        where: { id: deliveryId },
        data: {
          status: DeliveryStatus.DELIVERED,
          deliveredAt: new Date(),
          otpVerifiedAt: new Date(),
          proofNote: parsed.data.notes,
        },
      });

      await tx.order.update({
        where: { id: delivery.orderId },
        data: {
          status: OrderStatus.DELIVERED,
          deliveredAt: new Date(),
          ...(delivery.order.paymentMethod === PaymentMethod.COD
            ? { paymentStatus: PaymentStatus.CAPTURED }
            : {}),
          statusHistory: {
            create: {
              status: OrderStatus.DELIVERED,
              note: 'Delivered and verified via customer OTP.',
              actorId: user.id,
              actorRole: user.role,
            },
          },
        },
      });

      await tx.rider.update({
        where: { id: delivery.riderId },
        data: {
          totalDeliveries: { increment: 1 },
          totalEarnings: { increment: Number(delivery.riderPayout) },
        },
      });

      return updated;
    });

    this.events.emitOrderUpdated({
      orderId: delivery.orderId,
      orderNumber: delivery.order.orderNumber,
      status: OrderStatus.DELIVERED,
      warehouseId: delivery.order.warehouseId,
    });

    return result;
  }

  @Post('deliveries/:deliveryId/fail')
  async failDelivery(
    @Param('deliveryId') deliveryId: string,
    @Body() body: { reason: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!body?.reason) throw new BadRequestException('Failure reason is required');
    const delivery = await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: {
        status: DeliveryStatus.FAILED,
        failedReason: body.reason,
      },
      include: { order: true },
    });

    await this.prisma.order.update({
      where: { id: delivery.orderId },
      data: {
        status: OrderStatus.FAILED_DELIVERY,
        statusHistory: {
          create: {
            status: OrderStatus.FAILED_DELIVERY,
            note: `Delivery failed: ${body.reason}`,
            actorId: user.id,
            actorRole: user.role,
          },
        },
      },
    });

    return delivery;
  }
}

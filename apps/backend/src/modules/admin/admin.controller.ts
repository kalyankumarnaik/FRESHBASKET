import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DiscountType, OrderStatus, UserRole } from '@prisma/client';
import { productCreateSchema } from '@freshbasket/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('Admin & Analytics')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('overview')
  async getOverview() {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      activeCustomers,
      orders,
      batches,
      categories,
    ] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({
        where: {
          status: {
            in: [
              OrderStatus.ORDER_PLACED,
              OrderStatus.PAYMENT_CONFIRMED,
              OrderStatus.ORDER_ACCEPTED,
              OrderStatus.PICKING_IN_PROGRESS,
              OrderStatus.QUALITY_CHECK,
              OrderStatus.PACKED,
              OrderStatus.RIDER_ASSIGNED,
              OrderStatus.OUT_FOR_DELIVERY,
            ],
          },
        },
      }),
      this.prisma.order.count({ where: { status: OrderStatus.DELIVERED } }),
      this.prisma.order.count({ where: { status: OrderStatus.CANCELLED } }),
      this.prisma.user.count({ where: { role: UserRole.CUSTOMER, isActive: true } }),
      this.prisma.order.findMany({
        select: { grandTotal: true, createdAt: true, status: true },
        orderBy: { createdAt: 'desc' },
        take: 250,
      }),
      this.prisma.inventoryBatch.findMany({
        where: { isActive: true },
        include: { variant: { select: { reorderLevel: true, price: true } } },
      }),
      this.prisma.productCategory.findMany({
        include: { _count: { select: { products: true } } },
        orderBy: { sortOrder: 'asc' },
      }),
    ]);

    const totalSales = orders
      .filter((o) => o.status !== OrderStatus.CANCELLED)
      .reduce((sum, o) => sum + Number(o.grandTotal), 0);

    const todayRevenue = orders
      .filter((o) => o.createdAt >= todayStart && o.status !== OrderStatus.CANCELLED)
      .reduce((sum, o) => sum + Number(o.grandTotal), 0);

    const inventoryValue = batches.reduce(
      (sum, b) => sum + b.availableQty * Number(b.unitCost),
      0,
    );

    const lowStockCount = batches.filter((b) => b.availableQty <= b.variant.reorderLevel).length;

    // Group last 7 days order revenue
    const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, {
        date: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        revenue: 0,
        orders: 0,
      });
    }
    for (const o of orders) {
      if (o.status === OrderStatus.CANCELLED) continue;
      const key = o.createdAt.toISOString().slice(0, 10);
      const slot = dailyMap.get(key);
      if (slot) {
        slot.revenue += Number(o.grandTotal);
        slot.orders += 1;
      }
    }

    const topItems = await this.prisma.orderItem.groupBy({
      by: ['productName'],
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 6,
    });

    return {
      kpis: {
        totalSales,
        todayRevenue,
        totalOrders,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        activeCustomers,
        inventoryValue,
        lowStockCount,
      },
      revenueTrend: Array.from(dailyMap.values()),
      topProducts: topItems.map((i) => ({
        name: i.productName,
        unitsSold: i._sum.quantity ?? 0,
        revenue: Number(i._sum.lineTotal ?? 0),
      })),
      categoryBreakdown: categories.map((c) => ({
        name: c.name,
        productCount: c._count.products,
      })),
      forecastNote:
        'Demand forecast uses historical order averages when sufficient order history exists. Treat projections as operational estimates, not guaranteed sales.',
    };
  }

  @Get('forecast')
  async demandForecast() {
    const grouped = await this.prisma.orderItem.groupBy({
      by: ['productId', 'productName'],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 10,
    });

    const totalOrderCount = await this.prisma.order.count();
    const confidence = totalOrderCount >= 50 ? 'Moderate' : 'Low (early seed data)';

    return {
      confidence,
      sampleSizeOrders: totalOrderCount,
      disclaimer:
        'Projections are simple moving-average estimates based on recorded orders and should be paired with seasonal mandi judgment.',
      items: grouped.map((g) => {
        const sold = g._sum.quantity ?? 0;
        const dailyEstimate = Math.max(2, Math.ceil(sold / 7) + 2);
        return {
          productId: g.productId,
          productName: g.productName,
          recordedUnits: sold,
          estimatedNext7Days: dailyEstimate * 7,
          recommendedReorderUnits: dailyEstimate * 10,
        };
      }),
    };
  }

  @Get('customers')
  async listCustomers() {
    return this.prisma.user.findMany({
      where: { role: UserRole.CUSTOMER },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        _count: { select: { orders: true, addresses: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get('audit-logs')
  listAuditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Post('products')
  async createProduct(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = productCreateSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }
    const created = await this.prisma.product.create({ data: parsed.data });
    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        actorEmail: user.email,
        action: 'PRODUCT_CREATE',
        entity: 'Product',
        entityId: created.id,
        details: { name: created.name, slug: created.slug },
      },
    });
    return created;
  }

  @Patch('products/:id/toggle')
  async toggleProduct(@Param('id') id: string, @Body() body: { isActive: boolean }) {
    return this.prisma.product.update({
      where: { id },
      data: { isActive: body.isActive },
    });
  }

  @Post('coupons')
  async createCoupon(
    @Body()
    body: {
      code: string;
      title: string;
      description: string;
      discountType: DiscountType;
      discountValue: number;
      minOrderValue: number;
      maxDiscount?: number;
      validUntil: string;
    },
  ) {
    return this.prisma.coupon.create({
      data: {
        code: body.code.toUpperCase(),
        title: body.title,
        description: body.description,
        discountType: body.discountType,
        discountValue: body.discountValue,
        minOrderValue: body.minOrderValue,
        maxDiscount: body.maxDiscount,
        validUntil: new Date(body.validUntil),
      },
    });
  }

  @Get('coupons')
  listCoupons() {
    return this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  }
}

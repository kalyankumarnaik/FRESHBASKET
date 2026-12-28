import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SubscriptionFrequency, SubscriptionStatus, SupportPriority } from '@prisma/client';
import { addressSchema, reviewSchema, supportTicketSchema } from '@freshbasket/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Customer Account')
@Controller()
export class CustomerController {
  constructor(private readonly prisma: PrismaService) {}

  // --- Addresses ---
  @ApiBearerAuth()
  @Get('addresses')
  listAddresses(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.address.findMany({
      where: { userId: user.id },
      include: { city: { select: { id: true, name: true, slug: true } } },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  @ApiBearerAuth()
  @Post('addresses')
  async createAddress(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }
    if (parsed.data.isDefault) {
      await this.prisma.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }
    return this.prisma.address.create({
      data: {
        ...parsed.data,
        userId: user.id,
      },
      include: { city: { select: { id: true, name: true, slug: true } } },
    });
  }

  @ApiBearerAuth()
  @Delete('addresses/:id')
  async deleteAddress(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    await this.prisma.address.deleteMany({ where: { id, userId: user.id } });
    return { deleted: true };
  }

  // --- Wishlist ---
  @ApiBearerAuth()
  @Get('wishlist')
  async getWishlist(@CurrentUser() user: AuthenticatedUser) {
    const rows = await this.prisma.wishlistItem.findMany({
      where: { userId: user.id },
      include: {
        product: {
          include: {
            images: { where: { isPrimary: true }, take: 1 },
            category: { select: { name: true, slug: true } },
            variants: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => ({
      id: r.id,
      productId: r.productId,
      slug: r.product.slug,
      name: r.product.name,
      categoryName: r.product.category.name,
      imageUrl: r.product.images[0]?.url ?? '/images/categories/fresh-fruits.png',
      price: Number(r.product.variants[0]?.price ?? 0),
      originalPrice: Number(r.product.variants[0]?.originalPrice ?? 0),
      variantId: r.product.variants[0]?.id,
      variantLabel: r.product.variants[0]?.label,
    }));
  }

  @ApiBearerAuth()
  @Post('wishlist/toggle/:productId')
  async toggleWishlist(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId') productId: string,
  ) {
    const existing = await this.prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId: user.id, productId } },
    });
    if (existing) {
      await this.prisma.wishlistItem.delete({ where: { id: existing.id } });
      return { wishlisted: false };
    }
    await this.prisma.wishlistItem.create({ data: { userId: user.id, productId } });
    return { wishlisted: true };
  }

  // --- Reviews ---
  @ApiBearerAuth()
  @Post('reviews')
  async createReview(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }

    const purchased = await this.prisma.orderItem.findFirst({
      where: { productId: parsed.data.productId, order: { userId: user.id } },
    });

    const review = await this.prisma.review.upsert({
      where: {
        userId_productId: { userId: user.id, productId: parsed.data.productId },
      },
      update: {
        rating: parsed.data.rating,
        title: parsed.data.title,
        comment: parsed.data.comment,
      },
      create: {
        userId: user.id,
        productId: parsed.data.productId,
        rating: parsed.data.rating,
        title: parsed.data.title,
        comment: parsed.data.comment,
        isVerifiedPurchase: Boolean(purchased),
      },
    });

    const agg = await this.prisma.review.aggregate({
      where: { productId: parsed.data.productId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await this.prisma.product.update({
      where: { id: parsed.data.productId },
      data: {
        averageRating: agg._avg.rating ?? 0,
        reviewCount: agg._count.rating,
      },
    });

    return review;
  }

  // --- Notifications ---
  @ApiBearerAuth()
  @Get('notifications')
  listNotifications(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
  }

  @ApiBearerAuth()
  @Patch('notifications/:id/read')
  async markRead(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    await this.prisma.notification.updateMany({
      where: { id, userId: user.id },
      data: { isRead: true },
    });
    return { read: true };
  }

  // --- Support Tickets ---
  @ApiBearerAuth()
  @Get('support/tickets')
  listTickets(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.supportTicket.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  @ApiBearerAuth()
  @Post('support/tickets')
  createTicket(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = supportTicketSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }
    return this.prisma.supportTicket.create({
      data: {
        ticketCode: `TKT-${Date.now().toString().slice(-6)}`,
        userId: user.id,
        orderId: parsed.data.orderId,
        subject: parsed.data.subject,
        message: parsed.data.message,
        priority: parsed.data.priority as SupportPriority,
      },
    });
  }

  // --- Subscriptions ---
  @Public()
  @Get('subscriptions/plans')
  async listPlans() {
    const plans = await this.prisma.subscriptionPlan.findMany({ where: { isActive: true } });
    return plans.map((p) => ({
      ...p,
      price: Number(p.price),
      originalPrice: Number(p.originalPrice),
    }));
  }

  @ApiBearerAuth()
  @Get('subscriptions/my')
  async mySubscriptions(@CurrentUser() user: AuthenticatedUser) {
    const subs = await this.prisma.subscription.findMany({
      where: { userId: user.id },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });
    return subs.map((s) => ({ ...s, pricePerDelivery: Number(s.pricePerDelivery) }));
  }

  @ApiBearerAuth()
  @Post('subscriptions')
  async subscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { planId: string; frequency?: SubscriptionFrequency },
  ) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id: body.planId } });
    if (!plan) throw new NotFoundException('Subscription plan not found');
    const nextDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return this.prisma.subscription.create({
      data: {
        userId: user.id,
        planId: plan.id,
        name: plan.name,
        frequency: body.frequency ?? plan.frequency,
        pricePerDelivery: plan.price,
        nextDeliveryDate: nextDate,
      },
    });
  }

  @ApiBearerAuth()
  @Patch('subscriptions/:id/status')
  async updateSubscriptionStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: { status: SubscriptionStatus },
  ) {
    const sub = await this.prisma.subscription.findFirst({ where: { id, userId: user.id } });
    if (!sub) throw new NotFoundException('Subscription not found');
    return this.prisma.subscription.update({
      where: { id: sub.id },
      data: { status: body.status },
    });
  }

  // --- Coupons (public browsing) ---
  @Public()
  @Get('coupons/active')
  async activeCoupons() {
    const coupons = await this.prisma.coupon.findMany({
      where: { isActive: true, validUntil: { gt: new Date() } },
      orderBy: { minOrderValue: 'asc' },
    });
    return coupons.map((c) => ({
      ...c,
      discountValue: Number(c.discountValue),
      minOrderValue: Number(c.minOrderValue),
      maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
    }));
  }
}

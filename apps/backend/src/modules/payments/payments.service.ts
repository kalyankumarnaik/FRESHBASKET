import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { EventsGateway } from '../../realtime/events.gateway';

/**
 * Manages Razorpay payment order creation, server-side HMAC-SHA256 signature
 * verification, and webhook integrity checks. Never trusts frontend payment
 * callbacks without validating the cryptographic digest on the server.
 */
@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly events: EventsGateway,
  ) {}

  /** Creates a Razorpay order reference tied to an existing FreshBasket order. */
  async createRazorpayOrder(orderId: string, userId: string) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new NotFoundException('Order not found');

    const keyId = this.config.get<string>('RAZORPAY_KEY_ID');
    const isConfigured = Boolean(keyId && !keyId.includes('CHANGE_ME'));

    const amountPaise = Math.round(Number(order.grandTotal) * 100);
    const providerOrderId = `order_fb_${order.orderNumber}_${Date.now()}`;

    await this.prisma.payment.updateMany({
      where: { orderId: order.id },
      data: { providerOrderId },
    });

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      providerOrderId,
      amountPaise,
      currency: 'INR',
      keyId: isConfigured ? keyId : null,
      mode: isConfigured ? 'live_or_test' : 'awaiting_credentials',
      message: isConfigured
        ? 'Proceed to Razorpay Checkout.'
        : 'Razorpay credentials are not configured yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to enable live checkout.',
    };
  }

  async verifyRazorpaySignature(payload: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) {
    const secret = this.config.get<string>('RAZORPAY_KEY_SECRET');
    if (!secret || secret.includes('CHANGE_ME')) {
      throw new BadRequestException(
        'Razorpay secret is not configured on the server; cannot verify payment signature.',
      );
    }

    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${payload.razorpayOrderId}|${payload.razorpayPaymentId}`)
      .digest('hex');

    if (expected !== payload.razorpaySignature) {
      await this.prisma.payment.updateMany({
        where: { orderId: payload.orderId },
        data: { status: PaymentStatus.FAILED, failureReason: 'Invalid HMAC signature' },
      });
      throw new UnauthorizedException('Payment signature verification failed');
    }

    const order = await this.prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({
        where: { orderId: payload.orderId },
        data: {
          status: PaymentStatus.CAPTURED,
          providerOrderId: payload.razorpayOrderId,
          providerPaymentId: payload.razorpayPaymentId,
          providerSignature: payload.razorpaySignature,
          capturedAt: new Date(),
        },
      });
      return tx.order.update({
        where: { id: payload.orderId },
        data: {
          paymentStatus: PaymentStatus.CAPTURED,
          status: OrderStatus.PAYMENT_CONFIRMED,
          statusHistory: {
            create: {
              status: OrderStatus.PAYMENT_CONFIRMED,
              note: `Payment verified server-side (${payload.razorpayPaymentId})`,
              actorRole: 'SYSTEM',
            },
          },
        },
      });
    });

    this.events.emitOrderUpdated({
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: OrderStatus.PAYMENT_CONFIRMED,
      warehouseId: order.warehouseId,
    });

    return { verified: true, orderId: order.id, status: order.status };
  }

  async verifyWebhook(rawBody: string, signature: string) {
    const webhookSecret = this.config.get<string>('RAZORPAY_WEBHOOK_SECRET');
    if (!webhookSecret || webhookSecret.includes('CHANGE_ME')) {
      throw new BadRequestException('RAZORPAY_WEBHOOK_SECRET is not configured');
    }
    const digest = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
    if (digest !== signature) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
    return { received: true };
  }
}

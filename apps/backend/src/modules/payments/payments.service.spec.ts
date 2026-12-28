import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  const secret = 'test_razorpay_secret_key';
  const mockPrisma: Record<string, any> = {
    order: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    payment: {
      updateMany: jest.fn(),
    },
    $transaction: jest.fn((cb: (tx: Record<string, any>) => unknown) => cb(mockPrisma)),
  };
  const mockConfig = {
    get: jest.fn((key: string) => {
      if (key === 'RAZORPAY_KEY_SECRET') return secret;
      if (key === 'RAZORPAY_KEY_ID') return 'rzp_test_12345';
      if (key === 'RAZORPAY_WEBHOOK_SECRET') return 'whsec_test_999';
      return undefined;
    }),
  } as unknown as ConfigService;
  const mockEvents = {
    emitOrderUpdated: jest.fn(),
  };

  let service: PaymentsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new PaymentsService(mockPrisma as never, mockConfig, mockEvents as never);
  });

  it('verifies a valid Razorpay HMAC-SHA256 signature and confirms the order', async () => {
    const razorpayOrderId = 'order_123';
    const razorpayPaymentId = 'pay_456';
    const validSig = crypto
      .createHmac('sha256', secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    mockPrisma.order.update.mockResolvedValue({
      id: 'ord-1',
      orderNumber: 'FB-2026-1001',
      warehouseId: 'wh-1',
      status: OrderStatus.PAYMENT_CONFIRMED,
    });

    const result = await service.verifyRazorpaySignature({
      orderId: 'ord-1',
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature: validSig,
    });

    expect(result.verified).toBe(true);
    expect(result.status).toBe(OrderStatus.PAYMENT_CONFIRMED);
    expect(mockPrisma.payment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: PaymentStatus.CAPTURED }),
      }),
    );
    expect(mockEvents.emitOrderUpdated).toHaveBeenCalledTimes(1);
  });

  it('rejects an invalid Razorpay signature and marks payment FAILED', async () => {
    await expect(
      service.verifyRazorpaySignature({
        orderId: 'ord-1',
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_456',
        razorpaySignature: 'tampered_signature',
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(mockPrisma.payment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: PaymentStatus.FAILED }),
      }),
    );
  });

  it('rejects invalid webhook signatures', async () => {
    await expect(service.verifyWebhook('{"event":"payment.captured"}', 'bad-sig')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('fails cleanly when Razorpay secret is unconfigured', async () => {
    const unconfigured = {
      get: jest.fn(() => 'CHANGE_ME'),
    } as unknown as ConfigService;
    const svc = new PaymentsService(mockPrisma as never, unconfigured, mockEvents as never);

    await expect(
      svc.verifyRazorpaySignature({
        orderId: 'ord-1',
        razorpayOrderId: 'a',
        razorpayPaymentId: 'b',
        razorpaySignature: 'c',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});

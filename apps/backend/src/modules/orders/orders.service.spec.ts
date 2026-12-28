import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { OrderStatus, PaymentMethod, UserRole } from '@prisma/client';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  const mockTx: Record<string, any> = {
    address: { findFirst: jest.fn() },
    deliveryZone: { findFirst: jest.fn() },
    warehouse: { findFirst: jest.fn() },
    cart: { findUnique: jest.fn(), update: jest.fn() },
    cartItem: { deleteMany: jest.fn() },
    coupon: { findUnique: jest.fn(), update: jest.fn() },
    couponRedemption: { create: jest.fn() },
    inventoryBatch: { findMany: jest.fn(), findUnique: jest.fn(), updateMany: jest.fn(), update: jest.fn() },
    inventoryMovement: { create: jest.fn() },
    order: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
    payment: { create: jest.fn() },
  };

  const mockPrisma = {
    $transaction: jest.fn((cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
    order: mockTx.order,
  };
  const mockEvents = {
    emitNewWarehouseOrder: jest.fn(),
    emitOrderUpdated: jest.fn(),
  };
  const mockNotifications = {
    dispatch: jest.fn(),
  };

  let service: OrdersService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new OrdersService(mockPrisma as never, mockEvents as never, mockNotifications as never);
  });

  it('throws when checking out with an empty cart', async () => {
    mockTx.address.findFirst.mockResolvedValue({
      id: 'addr-1',
      cityId: 'city-1',
      pincode: '522002',
      city: { name: 'Guntur', minOrderValue: 99, freeDeliveryAbove: 299, baseDeliveryFee: 25, taxRatePercent: 0, estimatedMinMinutes: 12, estimatedMaxMinutes: 26 },
    });
    mockTx.deliveryZone.findFirst.mockResolvedValue({ warehouse: { id: 'wh-1', name: 'Guntur Hub' } });
    mockTx.cart.findUnique.mockResolvedValue({ id: 'cart-1', items: [] });

    await expect(
      service.checkout('user-1', { addressId: 'addr-1', paymentMethod: PaymentMethod.COD }),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents overselling when available batch stock is insufficient', async () => {
    mockTx.address.findFirst.mockResolvedValue({
      id: 'addr-1',
      cityId: 'city-1',
      pincode: '522002',
      city: { name: 'Guntur', minOrderValue: 50, freeDeliveryAbove: 299, baseDeliveryFee: 25, taxRatePercent: 0, estimatedMinMinutes: 12, estimatedMaxMinutes: 26 },
    });
    mockTx.deliveryZone.findFirst.mockResolvedValue({ warehouse: { id: 'wh-1', name: 'Guntur Hub' } });
    mockTx.cart.findUnique.mockResolvedValue({
      id: 'cart-1',
      couponCode: null,
      items: [
        {
          productId: 'p-1',
          variantId: 'v-1',
          quantity: 5,
          product: { name: 'Shimla Royal Apples', images: [] },
          variant: { price: 89, originalPrice: 110, label: '500 g', weightGrams: 500 },
        },
      ],
    });
    mockTx.inventoryBatch.findMany.mockResolvedValue([
      { id: 'b-1', availableQty: 2 },
    ]);
    mockTx.inventoryBatch.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      service.checkout('user-1', { addressId: 'addr-1', paymentMethod: PaymentMethod.COD }),
    ).rejects.toThrow('Insufficient stock');
  });

  it('blocks customers from cancelling another user order', async () => {
    mockTx.order.findUnique.mockResolvedValue({
      id: 'ord-1',
      userId: 'other-user',
      status: OrderStatus.ORDER_ACCEPTED,
      items: [],
    });

    await expect(
      service.cancelOrder('ord-1', 'user-1', UserRole.CUSTOMER),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks customers from cancelling orders already packed or out for delivery', async () => {
    mockTx.order.findUnique.mockResolvedValue({
      id: 'ord-1',
      userId: 'user-1',
      status: OrderStatus.OUT_FOR_DELIVERY,
      items: [],
    });

    await expect(
      service.cancelOrder('ord-1', 'user-1', UserRole.CUSTOMER),
    ).rejects.toThrow(BadRequestException);
  });
});

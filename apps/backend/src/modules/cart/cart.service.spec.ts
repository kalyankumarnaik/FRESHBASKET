import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DiscountType } from '@prisma/client';
import { CartService } from './cart.service';

describe('CartService', () => {
  const mockPrisma: Record<string, any> = {
    cart: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
    cartItem: { findMany: jest.fn(), findUnique: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
    city: { findUnique: jest.fn(), findFirst: jest.fn() },
    warehouse: { findMany: jest.fn() },
    productVariant: { findUnique: jest.fn() },
    coupon: { findUnique: jest.fn() },
  };

  let service: CartService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CartService(mockPrisma as never);
    mockPrisma.cart.findUnique.mockResolvedValue({ id: 'cart-1', couponCode: null });
    mockPrisma.city.findFirst.mockResolvedValue({
      id: 'city-1',
      baseDeliveryFee: 25,
      freeDeliveryAbove: 299,
      taxRatePercent: 0,
    });
    mockPrisma.warehouse.findMany.mockResolvedValue([{ id: 'wh-1' }]);
  });

  it('prevents adding more units than available inventory', async () => {
    mockPrisma.productVariant.findUnique.mockResolvedValue({
      id: 'var-1',
      productId: 'prod-1',
      isActive: true,
      inventoryBatches: [{ availableQty: 3 }],
    });
    mockPrisma.cartItem.findUnique.mockResolvedValue({ id: 'ci-1', quantity: 2 });

    await expect(
      service.addItem('user-1', { productId: 'prod-1', variantId: 'var-1', quantity: 2 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when variant does not exist', async () => {
    mockPrisma.productVariant.findUnique.mockResolvedValue(null);
    await expect(
      service.addItem('user-1', { productId: 'prod-1', variantId: 'missing', quantity: 1 }),
    ).rejects.toThrow(NotFoundException);
  });

  it('applies fixed coupon discount and waives delivery above threshold', async () => {
    mockPrisma.cart.findUnique.mockResolvedValue({ id: 'cart-1', couponCode: 'FRESH50' });
    mockPrisma.cartItem.findMany.mockResolvedValue([
      {
        id: 'ci-1',
        productId: 'p1',
        variantId: 'v1',
        quantity: 2,
        product: { name: 'Apples', slug: 'apples', images: [] },
        variant: {
          label: '1 kg',
          weightGrams: 1000,
          price: 169,
          originalPrice: 220,
          isWeightedProduce: true,
          inventoryBatches: [{ availableQty: 10 }],
        },
      },
    ]);
    mockPrisma.coupon.findUnique.mockResolvedValue({
      code: 'FRESH50',
      isActive: true,
      validUntil: new Date(Date.now() + 86400000),
      minOrderValue: 249,
      discountType: DiscountType.FIXED,
      discountValue: 50,
    });

    const summary = await service.getCart('user-1');
    expect(summary.subtotal).toBe(338);
    expect(summary.couponDiscount).toBe(50);
    expect(summary.deliveryFee).toBe(0);
    expect(summary.grandTotal).toBe(288);
    expect(summary.productDiscount).toBe(102);
  });
});

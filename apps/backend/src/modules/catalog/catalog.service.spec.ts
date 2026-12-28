import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  const mockPrisma = {
    city: { findUnique: jest.fn() },
    product: { findMany: jest.fn() },
  };

  let service: CatalogService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CatalogService(mockPrisma as never);
  });

  it('computes discount percentages, stock flags, and sorting accurately', async () => {
    mockPrisma.product.findMany.mockResolvedValue([
      {
        id: 'p1',
        name: 'Shimla Royal Apples',
        slug: 'shimla-royal-apples',
        shortDescription: 'Crisp apples',
        category: { id: 'c1', name: 'Fresh Fruits', slug: 'fresh-fruits' },
        images: [{ url: '/images/products/apples.jpg', altText: 'Apples' }],
        averageRating: 4.8,
        reviewCount: 30,
        isFeatured: true,
        isBestSeller: true,
        isSeasonal: false,
        isDealOfDay: false,
        isOrganic: false,
        freshnessLabel: 'Cold-chain',
        originInfo: 'Shimla',
        variants: [
          {
            id: 'v1',
            label: '500 g',
            weightGrams: 500,
            price: 80,
            originalPrice: 100,
            sku: 'FB-APP-500',
            isWeightedProduce: true,
            inventoryBatches: [{ availableQty: 12 }],
          },
        ],
      },
      {
        id: 'p2',
        name: 'Desi Red Tomatoes',
        slug: 'desi-red-tomatoes',
        shortDescription: 'Juicy tomatoes',
        category: { id: 'c2', name: 'Fresh Vegetables', slug: 'fresh-vegetables' },
        images: [{ url: '/images/products/tomatoes.jpg', altText: 'Tomatoes' }],
        averageRating: 4.6,
        reviewCount: 20,
        isFeatured: false,
        isBestSeller: true,
        isSeasonal: false,
        isDealOfDay: true,
        isOrganic: false,
        freshnessLabel: 'Morning lot',
        originInfo: 'Guntur',
        variants: [
          {
            id: 'v2',
            label: '500 g',
            weightGrams: 500,
            price: 25,
            originalPrice: 50,
            sku: 'FB-TOM-500',
            isWeightedProduce: true,
            inventoryBatches: [{ availableQty: 0 }],
          },
        ],
      },
    ]);

    const res = await service.listProducts({ sort: 'price_asc' });
    expect(res.data[0].slug).toBe('desi-red-tomatoes');
    expect(res.data[0].discountPercent).toBe(50);
    expect(res.data[0].inStock).toBe(false);
    expect(res.data[1].discountPercent).toBe(20);
    expect(res.data[1].inStock).toBe(true);

    const inStockOnly = await service.listProducts({ inStockOnly: true });
    expect(inStockOnly.data).toHaveLength(1);
    expect(inStockOnly.data[0].slug).toBe('shimla-royal-apples');
  });
});

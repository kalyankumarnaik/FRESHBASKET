import { CitiesController } from './cities.controller';

describe('CitiesController', () => {
  const mockPrisma = {
    city: { findMany: jest.fn(), findUnique: jest.fn() },
    deliveryZone: { findFirst: jest.fn() },
  };

  let controller: CitiesController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new CitiesController(mockPrisma as never);
  });

  it('rejects malformed pincodes without querying the database', async () => {
    const res = await controller.checkServiceability('5220');
    expect(res.serviceable).toBe(false);
    expect(mockPrisma.deliveryZone.findFirst).not.toHaveBeenCalled();
  });

  it('returns hub details and ETA window for a serviceable pincode', async () => {
    mockPrisma.deliveryZone.findFirst.mockResolvedValue({
      name: 'Brodipet',
      city: {
        id: 'c1',
        name: 'Guntur',
        slug: 'guntur',
        isActive: true,
        estimatedMinMinutes: 12,
        estimatedMaxMinutes: 26,
        minOrderValue: 99,
        baseDeliveryFee: 25,
        freeDeliveryAbove: 299,
      },
      warehouse: { id: 'w1', code: 'FB-GNT-01', name: 'Guntur Hub' },
    });

    const res = await controller.checkServiceability('522002');
    expect(res.serviceable).toBe(true);
    expect(res.city?.slug).toBe('guntur');
    expect(res.warehouse?.code).toBe('FB-GNT-01');
  });
});

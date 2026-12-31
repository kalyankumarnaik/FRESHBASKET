import { BadRequestException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { WarehouseController } from './warehouse.controller';

describe('WarehouseController', () => {
  const mockPrisma = {
    order: { findUnique: jest.fn(), update: jest.fn() },
    rider: { findFirst: jest.fn(), findUnique: jest.fn() },
    delivery: { upsert: jest.fn() },
    $transaction: jest.fn(),
  };
  const mockEvents = { emitOrderUpdated: jest.fn(), emitRiderAssigned: jest.fn() };
  const manager = {
    id: 'u-wh',
    email: 'wh@freshbasket.dev',
    fullName: 'Hub Manager',
    role: UserRole.WAREHOUSE_MANAGER,
  };

  let controller: WarehouseController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new WarehouseController(mockPrisma as never, mockEvents as never);
  });

  it('fails cleanly when no online rider is available at the hub', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-1',
      orderNumber: 'FB-2026-1002',
      warehouseId: 'wh-1',
      warehouse: { name: 'Guntur Hub' },
    });
    mockPrisma.rider.findFirst.mockResolvedValue(null);

    await expect(controller.assignRider('ord-1', {}, manager)).rejects.toThrow(BadRequestException);
  });
});

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { InventoryMovementType } from '@prisma/client';
import { InventoryService } from './inventory.service';

describe('InventoryService', () => {
  const mockTx: Record<string, any> = {
    warehouse: { findUnique: jest.fn() },
    productVariant: { findUnique: jest.fn() },
    inventoryBatch: { findUnique: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
    inventoryMovement: { create: jest.fn() },
  };
  const mockPrisma = {
    $transaction: jest.fn((cb: (tx: Record<string, any>) => unknown) => cb(mockTx)),
  };

  let service: InventoryService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new InventoryService(mockPrisma as never);
  });

  it('rejects receiving non-positive stock quantities', async () => {
    await expect(
      service.receiveStock('actor-1', {
        warehouseId: 'wh-1',
        variantId: 'var-1',
        quantity: 0,
        unitCost: 20,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents manual/damage adjustment from making batch stock negative', async () => {
    mockTx.inventoryBatch.findUnique.mockResolvedValue({
      id: 'b1',
      warehouseId: 'wh-1',
      variantId: 'v1',
      batchNumber: 'B-GNT-1',
      availableQty: 3,
    });

    await expect(
      service.adjustStock('actor-1', {
        warehouseId: 'wh-1',
        variantId: 'v1',
        batchId: 'b1',
        type: InventoryMovementType.DAMAGE_WRITE_OFF,
        quantityDelta: -5,
        reason: 'Transit crate crushed',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws when adjusting a nonexistent batch', async () => {
    mockTx.inventoryBatch.findUnique.mockResolvedValue(null);
    await expect(
      service.adjustStock('actor-1', {
        warehouseId: 'wh-1',
        variantId: 'v1',
        batchId: 'missing',
        type: InventoryMovementType.MANUAL_ADJUSTMENT,
        quantityDelta: 2,
        reason: 'Count reconciliation',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('records ledger entry and increments damagedQty on valid write-off', async () => {
    mockTx.inventoryBatch.findUnique.mockResolvedValue({
      id: 'b1',
      warehouseId: 'wh-1',
      variantId: 'v1',
      batchNumber: 'B-GNT-1',
      availableQty: 10,
    });
    mockTx.inventoryBatch.update.mockResolvedValue({ id: 'b1', availableQty: 8, damagedQty: 2 });

    const res = await service.adjustStock('actor-1', {
      warehouseId: 'wh-1',
      variantId: 'v1',
      batchId: 'b1',
      type: InventoryMovementType.DAMAGE_WRITE_OFF,
      quantityDelta: -2,
      reason: 'Soft spots during morning QC',
    });

    expect(res.availableQty).toBe(8);
    expect(mockTx.inventoryMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: InventoryMovementType.DAMAGE_WRITE_OFF,
          quantityDelta: -2,
          balanceAfter: 8,
        }),
      }),
    );
  });
});

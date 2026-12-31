import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InventoryMovementType, QualityInspectionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Manages FreshBasket-owned warehouse inventory using FEFO batch ordering and
 * an append-only InventoryMovement ledger so every unit change has an audited
 * reason, actor, and reference code.
 */
@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  /** Lists active inventory batches ordered by earliest expiry, optionally filtered to low stock. */
  async listBatches(warehouseId?: string, lowStockOnly = false) {
    const batches = await this.prisma.inventoryBatch.findMany({
      where: {
        isActive: true,
        ...(warehouseId ? { warehouseId } : {}),
      },
      include: {
        warehouse: { select: { id: true, name: true, code: true } },
        supplier: { select: { id: true, name: true } },
        variant: {
          include: { product: { select: { id: true, name: true, slug: true } } },
        },
      },
      orderBy: [{ expiryDate: 'asc' }, { availableQty: 'asc' }],
    });

    const mapped = batches.map((b) => ({
      ...b,
      unitCost: Number(b.unitCost),
      isLowStock: b.availableQty <= b.variant.reorderLevel,
    }));

    return lowStockOnly ? mapped.filter((b) => b.isLowStock) : mapped;
  }

  async listMovements(warehouseId?: string, limit = 100) {
    return this.prisma.inventoryMovement.findMany({
      where: { ...(warehouseId ? { warehouseId } : {}) },
      include: {
        warehouse: { select: { name: true, code: true } },
        variant: { include: { product: { select: { name: true } } } },
        batch: { select: { batchNumber: true } },
        actor: { select: { fullName: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(200, limit),
    });
  }

  async listSuppliers() {
    return this.prisma.supplier.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { purchaseOrders: true, inventoryBatches: true } } },
    });
  }

  async createSupplier(input: {
    code: string;
    name: string;
    contactPerson: string;
    phone: string;
    email?: string;
    supplierType: string;
    location: string;
  }) {
    return this.prisma.supplier.create({ data: input });
  }

  async listPurchaseOrders() {
    const pos = await this.prisma.purchaseOrder.findMany({
      include: {
        supplier: { select: { name: true, code: true } },
        warehouse: { select: { name: true, code: true } },
        items: { include: { variant: { include: { product: { select: { name: true } } } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return pos.map((po) => ({ ...po, totalAmount: Number(po.totalAmount) }));
  }

  async receiveStock(
    actorId: string,
    input: {
      warehouseId: string;
      variantId: string;
      supplierId?: string;
      quantity: number;
      unitCost: number;
      expiryDate?: string;
      qualityStatus?: QualityInspectionStatus;
      freshnessNotes?: string;
    },
  ) {
    if (input.quantity <= 0) {
      throw new BadRequestException('Received quantity must be positive');
    }

    return this.prisma.$transaction(async (tx) => {
      const wh = await tx.warehouse.findUnique({ where: { id: input.warehouseId } });
      if (!wh) throw new NotFoundException('Warehouse not found');
      const variant = await tx.productVariant.findUnique({ where: { id: input.variantId } });
      if (!variant) throw new NotFoundException('Variant not found');

      const batchNumber = `B-${wh.code.slice(3, 6)}-${Date.now().toString().slice(-6)}`;
      const batch = await tx.inventoryBatch.create({
        data: {
          batchNumber,
          warehouseId: input.warehouseId,
          variantId: input.variantId,
          supplierId: input.supplierId ?? null,
          expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
          inspectedAt: new Date(),
          qualityStatus: input.qualityStatus ?? QualityInspectionStatus.GRADE_A,
          freshnessNotes: input.freshnessNotes ?? 'Received and inspected at fulfilment hub.',
          unitCost: input.unitCost,
          initialQty: input.quantity,
          availableQty: input.quantity,
        },
      });

      await tx.inventoryMovement.create({
        data: {
          warehouseId: input.warehouseId,
          variantId: input.variantId,
          batchId: batch.id,
          type: InventoryMovementType.PURCHASE_RECEIVE,
          quantityDelta: input.quantity,
          balanceAfter: input.quantity,
          reason: `Stock receiving into batch ${batchNumber}`,
          referenceType: 'STOCK_RECEIVE',
          referenceCode: batchNumber,
          actorId,
        },
      });

      return { ...batch, unitCost: Number(batch.unitCost) };
    });
  }

  async adjustStock(
    actorId: string,
    input: {
      warehouseId: string;
      variantId: string;
      batchId?: string;
      type: InventoryMovementType;
      quantityDelta: number;
      reason: string;
      referenceCode?: string;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const batch = input.batchId
        ? await tx.inventoryBatch.findUnique({ where: { id: input.batchId } })
        : await tx.inventoryBatch.findFirst({
            where: { warehouseId: input.warehouseId, variantId: input.variantId, isActive: true },
            orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
          });

      if (!batch) throw new NotFoundException('Matching inventory batch not found');

      const nextQty = batch.availableQty + input.quantityDelta;
      if (nextQty < 0) {
        throw new BadRequestException(
          `Adjustment would make stock negative (current: ${batch.availableQty})`,
        );
      }

      const updateData: Record<string, unknown> = { availableQty: nextQty };
      if (input.type === InventoryMovementType.DAMAGE_WRITE_OFF && input.quantityDelta < 0) {
        updateData.damagedQty = { increment: Math.abs(input.quantityDelta) };
      }
      if (input.type === InventoryMovementType.EXPIRED_WRITE_OFF && input.quantityDelta < 0) {
        updateData.expiredQty = { increment: Math.abs(input.quantityDelta) };
      }

      const updated = await tx.inventoryBatch.update({
        where: { id: batch.id },
        data: updateData,
      });

      await tx.inventoryMovement.create({
        data: {
          warehouseId: batch.warehouseId,
          variantId: batch.variantId,
          batchId: batch.id,
          type: input.type,
          quantityDelta: input.quantityDelta,
          balanceAfter: nextQty,
          reason: input.reason,
          referenceType: input.type,
          referenceCode: input.referenceCode ?? batch.batchNumber,
          actorId,
        },
      });

      return updated;
    });
  }
}

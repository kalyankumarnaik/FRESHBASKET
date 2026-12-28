import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InventoryMovementType, QualityInspectionStatus, UserRole } from '@prisma/client';
import { inventoryAdjustmentSchema } from '@freshbasket/validation';
import { InventoryService } from './inventory.service';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('Inventory & Procurement')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Roles(UserRole.ADMIN, UserRole.WAREHOUSE_MANAGER, UserRole.PROCUREMENT)
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('batches')
  listBatches(
    @Query('warehouseId') warehouseId?: string,
    @Query('lowStock') lowStock?: string,
  ) {
    return this.inventory.listBatches(warehouseId, lowStock === 'true');
  }

  @Get('movements')
  listMovements(@Query('warehouseId') warehouseId?: string, @Query('limit') limit?: string) {
    return this.inventory.listMovements(warehouseId, limit ? Number(limit) : 100);
  }

  @Get('suppliers')
  listSuppliers() {
    return this.inventory.listSuppliers();
  }

  @Post('suppliers')
  createSupplier(
    @Body()
    body: {
      code: string;
      name: string;
      contactPerson: string;
      phone: string;
      email?: string;
      supplierType: string;
      location: string;
    },
  ) {
    return this.inventory.createSupplier(body);
  }

  @Get('purchase-orders')
  listPos() {
    return this.inventory.listPurchaseOrders();
  }

  @Post('receive')
  receive(
    @CurrentUser() user: AuthenticatedUser,
    @Body()
    body: {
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
    return this.inventory.receiveStock(user.id, body);
  }

  @Post('adjust')
  adjust(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = inventoryAdjustmentSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }
    return this.inventory.adjustStock(user.id, {
      ...parsed.data,
      type: parsed.data.type as InventoryMovementType,
    });
  }
}

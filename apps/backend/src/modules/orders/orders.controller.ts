import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrderStatus, PaymentMethod, UserRole } from '@prisma/client';
import { checkoutSchema } from '@freshbasket/validation';
import { OrdersService } from './orders.service';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('checkout')
  checkout(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }
    return this.ordersService.checkout(user.id, {
      ...parsed.data,
      paymentMethod: parsed.data.paymentMethod as PaymentMethod,
    });
  }

  @Get('my')
  listMyOrders(@CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.listMyOrders(user.id);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.WAREHOUSE_MANAGER, UserRole.SUPPORT)
  @Get()
  listAll(
    @Query('status') status?: OrderStatus,
    @Query('warehouseId') warehouseId?: string,
  ) {
    return this.ordersService.listAllOrders(status, warehouseId);
  }

  @Get(':id')
  getOne(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.getOrderDetail(id, user.id, user.role);
  }

  @Post(':id/cancel')
  cancel(
    @Param('id') id: string,
    @Body() body: { reason?: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.cancelOrder(id, user.id, user.role, body?.reason);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.WAREHOUSE_MANAGER, UserRole.PICKER)
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() body: { status: OrderStatus; note?: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!body?.status) throw new BadRequestException('Status is required');
    return this.ordersService.updateStatus(id, body.status, user.id, user.role, body.note);
  }
}

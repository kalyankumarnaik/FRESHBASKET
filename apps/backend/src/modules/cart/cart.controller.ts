import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { addToCartSchema, couponApplySchema, updateCartItemSchema } from '@freshbasket/validation';
import { CartService } from './cart.service';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Cart')
@ApiBearerAuth()
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  getCart(@CurrentUser() user: AuthenticatedUser, @Query('city') citySlug?: string) {
    return this.cartService.getCart(user.id, citySlug);
  }

  @Post('items')
  addItem(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
    @Query('city') citySlug?: string,
  ) {
    const parsed = addToCartSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }
    return this.cartService.addItem(user.id, parsed.data, citySlug);
  }

  @Patch('items/:id')
  updateItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') itemId: string,
    @Body() body: unknown,
    @Query('city') citySlug?: string,
  ) {
    const parsed = updateCartItemSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }
    return this.cartService.updateItem(user.id, itemId, parsed.data.quantity, citySlug);
  }

  @Delete('items/:id')
  removeItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') itemId: string,
    @Query('city') citySlug?: string,
  ) {
    return this.cartService.updateItem(user.id, itemId, 0, citySlug);
  }

  @Post('coupon')
  applyCoupon(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
    @Query('city') citySlug?: string,
  ) {
    const parsed = couponApplySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }
    return this.cartService.applyCoupon(user.id, parsed.data.code, citySlug);
  }

  @Delete('coupon')
  removeCoupon(@CurrentUser() user: AuthenticatedUser, @Query('city') citySlug?: string) {
    return this.cartService.removeCoupon(user.id, citySlug);
  }
}

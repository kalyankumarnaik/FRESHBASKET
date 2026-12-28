import { Body, Controller, Headers, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { PaymentsService } from './payments.service';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @ApiBearerAuth()
  @Post('razorpay/:orderId/create')
  createOrder(@Param('orderId') orderId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.payments.createRazorpayOrder(orderId, user.id);
  }

  @ApiBearerAuth()
  @Post('razorpay/verify')
  verify(
    @Body()
    body: {
      orderId: string;
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    },
  ) {
    return this.payments.verifyRazorpaySignature(body);
  }

  @Public()
  @Post('razorpay/webhook')
  webhook(@Req() req: Request, @Headers('x-razorpay-signature') signature: string) {
    const rawBody = JSON.stringify(req.body ?? {});
    return this.payments.verifyWebhook(rawBody, signature ?? '');
  }
}

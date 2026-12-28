import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { OrderStatus } from '@prisma/client';

@WebSocketGateway({
  cors: {
    origin: true,
    credentials: true,
  },
  namespace: '/realtime',
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(EventsGateway.name);

  handleConnection(client: Socket) {
    this.logger.debug(`Socket connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('join:order')
  handleJoinOrder(@ConnectedSocket() client: Socket, @MessageBody() data: { orderId: string }) {
    if (data?.orderId) {
      client.join(`order:${data.orderId}`);
    }
  }

  @SubscribeMessage('join:warehouse')
  handleJoinWarehouse(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { warehouseId: string },
  ) {
    if (data?.warehouseId) {
      client.join(`warehouse:${data.warehouseId}`);
    }
  }

  @SubscribeMessage('join:rider')
  handleJoinRider(@ConnectedSocket() client: Socket, @MessageBody() data: { riderId: string }) {
    if (data?.riderId) {
      client.join(`rider:${data.riderId}`);
    }
  }

  emitOrderUpdated(payload: {
    orderId: string;
    orderNumber: string;
    status: OrderStatus;
    warehouseId?: string;
    note?: string;
  }) {
    if (!this.server) return;
    const message = {
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    this.server.to(`order:${payload.orderId}`).emit('order:updated', message);
    if (payload.warehouseId) {
      this.server.to(`warehouse:${payload.warehouseId}`).emit('order:updated', message);
    }
  }

  emitNewWarehouseOrder(payload: {
    orderId: string;
    orderNumber: string;
    warehouseId: string;
    itemCount: number;
  }) {
    if (!this.server) return;
    this.server.to(`warehouse:${payload.warehouseId}`).emit('warehouse:new-order', {
      ...payload,
      createdAt: new Date().toISOString(),
    });
  }

  emitRiderAssigned(payload: {
    orderId: string;
    orderNumber: string;
    riderId: string;
    deliveryId: string;
    warehouseName: string;
  }) {
    if (!this.server) return;
    this.server.to(`rider:${payload.riderId}`).emit('rider:assigned', payload);
    this.server.to(`order:${payload.orderId}`).emit('rider:assigned', payload);
  }
}

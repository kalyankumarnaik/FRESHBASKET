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

/**
 * Parses configured CORS_ORIGINS into an explicit Socket.IO origin allowlist
 * so credentials are never reflected back to arbitrary third-party origins.
 */
function resolveSocketOrigins(): string[] {
  const configured =
    process.env.CORS_ORIGINS ||
    'http://localhost:3000,http://localhost:3001,http://localhost:3002,http://localhost:3003';
  return configured
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Real-time Socket.IO gateway delivering order tracking updates, warehouse
 * incoming-order notifications, and rider assignment events.
 */
@WebSocketGateway({
  cors: {
    origin: resolveSocketOrigins(),
    credentials: true,
  },
  namespace: '/realtime',
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(EventsGateway.name);

  /** Logs newly connected WebSocket client identifiers for diagnostics. */
  handleConnection(client: Socket) {
    this.logger.debug(`Socket connected: ${client.id}`);
  }

  /** Logs disconnected WebSocket client identifiers for diagnostics. */
  handleDisconnect(client: Socket) {
    this.logger.debug(`Socket disconnected: ${client.id}`);
  }

  /** Subscribes a client socket to updates for a specific order room. */
  @SubscribeMessage('join:order')
  handleJoinOrder(@ConnectedSocket() client: Socket, @MessageBody() data: { orderId: string }) {
    if (data?.orderId) {
      client.join(`order:${data.orderId}`);
    }
  }

  /** Subscribes a hub dashboard socket to real-time incoming orders. */
  @SubscribeMessage('join:warehouse')
  handleJoinWarehouse(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { warehouseId: string },
  ) {
    if (data?.warehouseId) {
      client.join(`warehouse:${data.warehouseId}`);
    }
  }

  /** Subscribes a rider PWA socket to assignment notifications. */
  @SubscribeMessage('join:rider')
  handleJoinRider(@ConnectedSocket() client: Socket, @MessageBody() data: { riderId: string }) {
    if (data?.riderId) {
      client.join(`rider:${data.riderId}`);
    }
  }

  /** Broadcasts an order lifecycle transition to the order and hub rooms. */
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

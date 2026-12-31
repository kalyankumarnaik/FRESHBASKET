import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';

export interface NotificationJobPayload {
  userId: string;
  type: string;
  title: string;
  message: string;
  channel?: 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP';
  metadata?: Record<string, unknown>;
}

/**
 * Persists in-app notifications directly to PostgreSQL and optionally enqueues
 * outbound jobs (email/SMS/WhatsApp) into BullMQ when Redis is enabled.
 */
@Injectable()
export class NotificationQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(NotificationQueueService.name);
  private redisClient: IORedis | null = null;
  private queue: Queue | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const enabled = this.config.get<string>('REDIS_ENABLED') === 'true';
    const redisUrl = this.config.get<string>('REDIS_URL');
    if (enabled && redisUrl) {
      try {
        this.redisClient = new IORedis(redisUrl, { maxRetriesPerRequest: null });
        this.queue = new Queue('freshbasket-notifications', { connection: this.redisClient });
        this.logger.log('BullMQ notification queue connected to Redis');
      } catch (err) {
        this.logger.warn(
          `Redis queue disabled (${err instanceof Error ? err.message : 'connection error'}). Falling back to direct DB notifications.`,
        );
      }
    } else {
      this.logger.log('REDIS_ENABLED is not true; using direct DB notification persistence.');
    }
  }

  async dispatch(payload: NotificationJobPayload) {
    await this.prisma.notification.create({
      data: {
        userId: payload.userId,
        type: payload.type,
        title: payload.title,
        message: payload.message,
        channel: payload.channel ?? 'IN_APP',
        metadata: payload.metadata ? (payload.metadata as object) : undefined,
      },
    });

    if (this.queue) {
      await this.queue.add('deliver-notification', payload, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 500,
      });
    }
  }

  async onModuleDestroy() {
    await this.queue?.close();
    await this.redisClient?.quit();
  }
}

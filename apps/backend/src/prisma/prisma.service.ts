import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Connected to PostgreSQL database');
    } catch (error) {
      this.logger.warn(
        `PostgreSQL connection deferred (${error instanceof Error ? error.message : 'unknown error'}). Ensure DATABASE_URL is running before invoking DB routes.`,
      );
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

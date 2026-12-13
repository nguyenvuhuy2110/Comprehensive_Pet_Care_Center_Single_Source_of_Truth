import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  public isDatabaseConnected = false;

  async onModuleInit(): Promise<void> {
    if (!process.env.DATABASE_URL) {
      this.isDatabaseConnected = false;
      this.logger.log(
        'Chế độ Embedded Persistent Live Store (apps/api/data/pawfect-live-center.json) đã kích hoạt — Không cần cài đặt PostgreSQL ngoài.',
      );
      return;
    }

    try {
      await this.$connect();
      this.isDatabaseConnected = true;
      this.logger.log('Đã kết nối PostgreSQL thành công qua Prisma.');
    } catch (error) {
      this.isDatabaseConnected = false;
      this.logger.warn(
        `Không thể kết nối PostgreSQL (${(error as Error).message}). Tự động chuyển sang Embedded Persistent Live Store.`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.isDatabaseConnected) {
      await this.$disconnect();
    }
  }
}

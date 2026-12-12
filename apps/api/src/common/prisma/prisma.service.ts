import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    if (!process.env.DATABASE_URL) {
      this.logger.warn(
        'DATABASE_URL chưa được cấu hình. API vẫn khởi động để phục vụ Swagger & Health-check.',
      );
      return;
    }

    try {
      await this.$connect();
      this.logger.log('Đã kết nối PostgreSQL thành công qua Prisma.');
    } catch (error) {
      this.logger.warn(
        `Không thể kết nối PostgreSQL ngay lúc khởi động (${(error as Error).message}). Sẽ tự kết nối lại khi có truy vấn.`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

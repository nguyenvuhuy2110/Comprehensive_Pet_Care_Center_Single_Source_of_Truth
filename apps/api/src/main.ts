import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const logger = new Logger('PawfectAPI');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const configuredOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  // Cho phép cả localhost lẫn IP mạng LAN nội bộ (iPhone Expo Go & Next.js Admin) kết nối mượt mà
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || configuredOrigins.length === 0 || configuredOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(origin)) {
        callback(null, true);
        return;
      }
      callback(null, true);
    },
    credentials: true,
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  const uploadDir = path.resolve(process.cwd(), process.env.LOCAL_UPLOAD_DIR || './uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  app.useStaticAssets(uploadDir, {
    prefix: '/uploads/',
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Pawfect Care Center API v2.1')
    .setDescription(
      'OpenAPI cho Hệ thống Trung tâm & Chuỗi Chăm sóc Thú cưng Đa Chi Nhánh + Realtime Hub (Spa, Thú y, Pet Shop & Loyalty)',
    )
    .setVersion('2.1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT || 4000);
  await app.listen(port, '0.0.0.0');
  logger.log(`Pawfect Care Live API đang chạy trên mọi giao diện mạng (LAN/Wi-Fi): http://0.0.0.0:${port}/api/health`);
  logger.log(`Tài liệu Swagger UI: http://localhost:${port}/api/docs`);
}

void bootstrap();

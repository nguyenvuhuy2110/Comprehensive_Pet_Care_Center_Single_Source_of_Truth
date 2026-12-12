import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as path from 'path';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const logger = new Logger('PawfectAPI');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const origins = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:8081')
    .split(',')
    .map((origin) => origin.trim());

  app.enableCors({
    origin: origins,
    credentials: true,
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Phục vụ file ảnh/video tải lên cục bộ trong quá trình phát triển
  app.useStaticAssets(path.resolve(process.cwd(), process.env.LOCAL_UPLOAD_DIR || './uploads'), {
    prefix: '/uploads/',
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('🐾 Pawfect Care Center API')
    .setDescription(
      'Tài liệu OpenAPI cho Hệ thống Trung tâm & Chuỗi Chăm sóc Thú cưng Toàn diện (Spa, Thú y, Pet Shop & Loyalty)',
    )
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT || 4000);
  await app.listen(port);
  logger.log(`🐾 Pawfect Care API đang chạy tại: http://localhost:${port}/api/health`);
  logger.log(`📚 Tài liệu Swagger UI: http://localhost:${port}/api/docs`);
}

void bootstrap();

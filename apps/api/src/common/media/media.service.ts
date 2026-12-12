import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';

export type MediaFolder =
  | 'pet-avatars'
  | 'spa-precheck'
  | 'spa-before-after'
  | 'vet-medical'
  | 'boarding-diary'
  | 'shop-products';

export interface UploadedMediaResult {
  url: string;
  provider: 'local' | 'cloudinary';
  key: string;
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(private readonly config: ConfigService) {}

  async saveBuffer(params: {
    buffer: Buffer;
    originalName: string;
    folder: MediaFolder;
  }): Promise<UploadedMediaResult> {
    const provider = this.config.get<string>('STORAGE_PROVIDER', 'local');
    const ext = path.extname(params.originalName || '.jpg') || '.jpg';
    const fileName = `${Date.now()}-${randomUUID()}${ext}`;
    const relativeKey = `${params.folder}/${fileName}`;

    if (provider === 'cloudinary') {
      // Adapter sẵn sàng kết nối Cloudinary SDK khi triển khai Production (Đợt 8)
      const cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME', 'demo');
      this.logger.log(`[Cloudinary Ready] Prepared asset key=${relativeKey}`);
      return {
        url: `https://res.cloudinary.com/${cloudName}/image/upload/${relativeKey}`,
        provider: 'cloudinary',
        key: relativeKey,
      };
    }

    const baseUploadDir = this.config.get<string>('LOCAL_UPLOAD_DIR', './uploads');
    const targetDir = path.resolve(process.cwd(), baseUploadDir, params.folder);
    await fs.promises.mkdir(targetDir, { recursive: true });
    await fs.promises.writeFile(path.join(targetDir, fileName), params.buffer);

    const publicBaseUrl = this.config.get<string>('PUBLIC_API_BASE_URL', 'http://localhost:4000');
    return {
      url: `${publicBaseUrl}/uploads/${relativeKey}`,
      provider: 'local',
      key: relativeKey,
    };
  }
}

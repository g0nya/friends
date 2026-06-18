import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { STORAGE_PORT, StoragePort } from '../../infra/storage/storage.port';
import { AntivirusService } from '../../infra/antivirus/antivirus.service';
import { AppConfig } from '../../config/configuration';

// Magic-byte signatures — never trust the client-declared Content-Type alone.
const MAGIC: Record<string, number[][]> = {
  'image/jpeg': [[0xff, 0xd8, 0xff]],
  'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  'image/webp': [[0x52, 0x49, 0x46, 0x46]], // "RIFF" (+ WEBP at offset 8)
};

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly uploads: AppConfig['uploads'];
  private readonly storageCfg: AppConfig['storage'];

  constructor(
    @Inject(STORAGE_PORT) private readonly storage: StoragePort,
    private readonly antivirus: AntivirusService,
    config: ConfigService,
  ) {
    this.uploads = config.get<AppConfig['uploads']>('uploads')!;
    this.storageCfg = config.get<AppConfig['storage']>('storage')!;
  }

  // Step 1: validate the request, hand back a short-lived upload URL to quarantine.
  async createUploadUrl(contentType: string, sizeBytes: number) {
    if (!this.uploads.allowedImageMime.includes(contentType)) {
      throw new BadRequestException(`Unsupported type: ${contentType}`);
    }
    if (sizeBytes <= 0 || sizeBytes > this.uploads.maxSizeBytes) {
      throw new BadRequestException(`File too large (max ${this.uploads.maxSizeBytes} bytes)`);
    }
    const ext = contentType.split('/')[1];
    const key = `uploads/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${ext}`;
    const presigned = await this.storage.createUploadUrl({
      key,
      contentType,
      maxSizeBytes: this.uploads.maxSizeBytes,
      bucket: this.storageCfg.quarantineBucket,
    });
    return { uploadUrl: presigned.url, key, expiresIn: 300 };
  }

  // Step 2: pull from quarantine, verify magic bytes + size, AV-scan, then promote.
  async confirmUpload(key: string, declaredMime: string) {
    const buffer = await this.storage.getObject(key, this.storageCfg.quarantineBucket);

    if (buffer.length > this.uploads.maxSizeBytes) {
      await this.discard(key);
      throw new BadRequestException('File exceeds max size');
    }
    if (!this.matchesMagic(buffer, declaredMime)) {
      await this.discard(key);
      throw new BadRequestException('File content does not match declared type');
    }

    const scan = await this.antivirus.scanBuffer(buffer);
    if (!scan.clean) {
      await this.discard(key);
      this.logger.warn(`Rejected infected upload ${key}: ${scan.viruses.join(',')}`);
      throw new BadRequestException('File failed antivirus scan');
    }

    await this.storage.moveObject(
      { key, bucket: this.storageCfg.quarantineBucket },
      { key, bucket: this.storageCfg.bucket },
    );
    return { key, url: this.storage.publicUrl(key) };
  }

  private async discard(key: string): Promise<void> {
    await this.storage.deleteObject(key, this.storageCfg.quarantineBucket).catch(() => undefined);
  }

  private matchesMagic(buffer: Buffer, mime: string): boolean {
    const sigs = MAGIC[mime];
    if (!sigs) return false;
    return sigs.some((sig) => sig.every((byte, i) => buffer[i] === byte));
  }
}

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { AppConfig } from '../../config/configuration';
import { PresignedUpload, StoragePort } from './storage.port';

@Injectable()
export class S3StorageAdapter implements StoragePort {
  private readonly s3: S3Client;
  private readonly cfg: AppConfig['storage'];

  constructor(config: ConfigService) {
    this.cfg = config.get<AppConfig['storage']>('storage')!;
    this.s3 = new S3Client({
      endpoint: this.cfg.endpoint,
      region: this.cfg.region,
      forcePathStyle: this.cfg.forcePathStyle, // MinIO requires path-style
      credentials: { accessKeyId: this.cfg.accessKey, secretAccessKey: this.cfg.secretKey },
    });
  }

  async createUploadUrl(params: {
    key: string;
    contentType: string;
    maxSizeBytes: number;
    bucket?: string;
  }): Promise<PresignedUpload> {
    const bucket = params.bucket ?? this.cfg.quarantineBucket;
    const cmd = new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      ContentType: params.contentType,
    });
    const url = await getSignedUrl(this.s3, cmd, { expiresIn: 300 });
    return { url, key: params.key };
  }

  async getObject(key: string, bucket = this.cfg.bucket): Promise<Buffer> {
    const res = await this.s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const bytes = await res.Body!.transformToByteArray();
    return Buffer.from(bytes);
  }

  async putObject(key: string, body: Buffer, contentType: string, bucket = this.cfg.bucket): Promise<void> {
    await this.s3.send(
      new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }),
    );
  }

  async moveObject(
    from: { key: string; bucket: string },
    to: { key: string; bucket: string },
  ): Promise<void> {
    await this.s3.send(
      new CopyObjectCommand({
        Bucket: to.bucket,
        Key: to.key,
        CopySource: `${from.bucket}/${from.key}`,
      }),
    );
    await this.deleteObject(from.key, from.bucket);
  }

  async deleteObject(key: string, bucket = this.cfg.bucket): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }

  publicUrl(key: string): string {
    return `${this.cfg.publicUrl.replace(/\/$/, '')}/${key}`;
  }
}

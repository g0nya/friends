// Abstraction so the rest of the app never depends on a concrete S3 vendor.
// MinIO now, Cloudflare R2 later — same interface, just different env config.

export const STORAGE_PORT = Symbol('STORAGE_PORT');

export interface PresignedUpload {
  url: string;
  fields?: Record<string, string>;
  key: string;
}

export interface StoragePort {
  /** Pre-signed PUT URL for direct browser upload into the quarantine bucket. */
  createUploadUrl(params: {
    key: string;
    contentType: string;
    maxSizeBytes: number;
    bucket?: string;
  }): Promise<PresignedUpload>;

  getObject(key: string, bucket?: string): Promise<Buffer>;
  putObject(key: string, body: Buffer, contentType: string, bucket?: string): Promise<void>;
  moveObject(from: { key: string; bucket: string }, to: { key: string; bucket: string }): Promise<void>;
  deleteObject(key: string, bucket?: string): Promise<void>;
  publicUrl(key: string): string;
}

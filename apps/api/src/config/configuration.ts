// Centralized, typed configuration. Validated at boot (see env.validation.ts).

export interface AppConfig {
  nodeEnv: string;
  isProd: boolean;
  api: {
    port: number;
    url: string;
    webUrl: string;
    corsOrigins: string[];
  };
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    accessTtl: number;
    refreshTtl: number;
    cookieDomain: string;
    cookieSecure: boolean;
  };
  redisUrl: string;
  smtp: {
    host: string;
    port: number;
    user?: string;
    password?: string;
    from: string;
  };
  turnstile: { secretKey: string; enabled: boolean };
  storage: {
    endpoint: string;
    region: string;
    accessKey: string;
    secretKey: string;
    bucket: string;
    quarantineBucket: string;
    forcePathStyle: boolean;
    publicUrl: string;
  };
  clamav: { host: string; port: number; enabled: boolean };
  uploads: { maxSizeBytes: number; allowedImageMime: string[] };
  sentryDsn?: string;
  logLevel: string;
}

export default (): AppConfig => {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  return {
    nodeEnv,
    isProd: nodeEnv === 'production',
    api: {
      port: parseInt(process.env.API_PORT ?? '4000', 10),
      url: process.env.API_URL ?? 'http://localhost:4000',
      webUrl: process.env.WEB_URL ?? 'http://localhost:3000',
      corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:3000').split(','),
    },
    jwt: {
      accessSecret: process.env.JWT_ACCESS_SECRET!,
      refreshSecret: process.env.JWT_REFRESH_SECRET!,
      accessTtl: parseInt(process.env.JWT_ACCESS_TTL ?? '900', 10),
      refreshTtl: parseInt(process.env.JWT_REFRESH_TTL ?? '2592000', 10),
      cookieDomain: process.env.COOKIE_DOMAIN ?? 'localhost',
      cookieSecure: process.env.COOKIE_SECURE === 'true',
    },
    redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
    smtp: {
      host: process.env.SMTP_HOST ?? 'localhost',
      port: parseInt(process.env.SMTP_PORT ?? '1025', 10),
      user: process.env.SMTP_USER || undefined,
      password: process.env.SMTP_PASSWORD || undefined,
      from: process.env.SMTP_FROM ?? 'Events <no-reply@events.local>',
    },
    turnstile: {
      secretKey: process.env.TURNSTILE_SECRET_KEY ?? '',
      enabled: process.env.TURNSTILE_ENABLED === 'true',
    },
    storage: {
      endpoint: process.env.S3_ENDPOINT ?? 'http://localhost:9000',
      region: process.env.S3_REGION ?? 'us-east-1',
      accessKey: process.env.S3_ACCESS_KEY ?? 'minioadmin',
      secretKey: process.env.S3_SECRET_KEY ?? 'minioadmin',
      bucket: process.env.S3_BUCKET ?? 'events-media',
      quarantineBucket: process.env.S3_BUCKET_QUARANTINE ?? 'events-quarantine',
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== 'false',
      publicUrl: process.env.S3_PUBLIC_URL ?? 'http://localhost:9000/events-media',
    },
    clamav: {
      host: process.env.CLAMAV_HOST ?? 'localhost',
      port: parseInt(process.env.CLAMAV_PORT ?? '3310', 10),
      enabled: process.env.CLAMAV_ENABLED === 'true',
    },
    uploads: {
      maxSizeBytes: parseInt(process.env.MAX_UPLOAD_SIZE_BYTES ?? '5242880', 10),
      allowedImageMime: (process.env.ALLOWED_IMAGE_MIME ?? 'image/jpeg,image/png,image/webp').split(
        ',',
      ),
    },
    sentryDsn: process.env.SENTRY_DSN || undefined,
    logLevel: process.env.LOG_LEVEL ?? 'info',
  };
};

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import NodeClam from 'clamscan';
import { AppConfig } from '../../config/configuration';

export type ScanResult = { clean: boolean; viruses: string[] };

@Injectable()
export class AntivirusService {
  private readonly logger = new Logger(AntivirusService.name);
  private clamInit?: Promise<any>;
  private readonly cfg: AppConfig['clamav'];

  constructor(config: ConfigService) {
    this.cfg = config.get<AppConfig['clamav']>('clamav')!;
  }

  private getClam(): Promise<any> {
    if (!this.clamInit) {
      this.clamInit = new NodeClam().init({
        clamdscan: { host: this.cfg.host, port: this.cfg.port, timeout: 30_000 },
        preference: 'clamdscan',
      });
    }
    return this.clamInit!;
  }

  /** Scan a buffer. If AV is disabled (e.g. local dev), treat as clean. */
  async scanBuffer(buffer: Buffer): Promise<ScanResult> {
    if (!this.cfg.enabled) return { clean: true, viruses: [] };
    try {
      const clam = await this.getClam();
      const { isInfected, viruses } = await clam.scanStream(bufferToStream(buffer));
      return { clean: !isInfected, viruses: viruses ?? [] };
    } catch (err) {
      this.logger.error('ClamAV scan failed', err as Error);
      // Fail closed: a file we cannot scan is not allowed through.
      return { clean: false, viruses: ['SCAN_FAILED'] };
    }
  }
}

function bufferToStream(buffer: Buffer): NodeJS.ReadableStream {
  const { Readable } = require('stream');
  return Readable.from(buffer);
}

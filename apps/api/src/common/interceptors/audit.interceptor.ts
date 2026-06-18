import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { AUDIT_ACTION_KEY } from '../decorators/audit.decorator';

// Writes an audit_logs row for any handler annotated with @Audit('action').
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const action = this.reflector.get<string>(AUDIT_ACTION_KEY, context.getHandler());
    if (!action) return next.handle();

    const req = context.switchToHttp().getRequest();
    const actorId: string | undefined = req.user?.id;
    const ip: string | undefined = req.ip;

    return next.handle().pipe(
      tap((result: { id?: string } | undefined) => {
        void this.prisma.auditLog
          .create({
            data: {
              actorId: actorId ?? null,
              action,
              targetType: req.params?.type ?? null,
              targetId: result?.id ?? req.params?.id ?? null,
              ipAddress: ip ?? null,
              meta: { method: req.method, path: req.url },
            },
          })
          .catch(() => undefined);
      }),
    );
  }
}

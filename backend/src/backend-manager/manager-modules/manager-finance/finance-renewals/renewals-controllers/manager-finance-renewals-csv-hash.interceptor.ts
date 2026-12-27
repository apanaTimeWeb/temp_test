// RESPONSIBILITY: Computes SHA-256 fingerprint of uploaded CSV buffer so IdempotencyInterceptor detects changed files on retry (Rule 103).
// FLOW: FileInterceptor -> ManagerFinanceRenewalsCsvHashInterceptor -> IdempotencyInterceptor -> CommandController

import { createHash } from 'node:crypto';

import { Injectable, type CallHandler, type ExecutionContext, type NestInterceptor } from '@nestjs/common';

import type { Observable } from 'rxjs';

interface MultipartRequest {
  body?: Record<string, unknown>;
  file?: { buffer?: Buffer; size?: number; originalname?: string };
}

@Injectable()
export class ManagerFinanceRenewalsCsvHashInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<MultipartRequest>();
    if (req) {
      const buf = req.file?.buffer;
      const csvSha256 = buf ? createHash('sha256').update(buf).digest('hex') : 'empty';
      req.body = {
        ...(req.body && typeof req.body === 'object' ? req.body : {}),
        __csvSha256: csvSha256,
        __csvSize: req.file?.size ?? buf?.length ?? 0,
      };
    }
    return next.handle();
  }
}

// RESPONSIBILITY: Normalizes non-enveloped controller responses into the standard ApiResponse<T> envelope.
// FLOW: Controller -> SuperadminResponseInterceptor -> HTTP Response

import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';

import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface SuperadminApiEnvelope<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

@Injectable()
export class SuperadminResponseInterceptor<T> implements NestInterceptor<T, SuperadminApiEnvelope<T> | T> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<SuperadminApiEnvelope<T> | T> {
    const request = context.switchToHttp().getRequest<{ query?: Record<string, unknown> }>();
    const isRag = request?.query?.format === 'rag';

    return next.handle().pipe(
      map((payload) => {
        if (isRag || payload === undefined || payload === null) {
          return payload;
        }
        if (typeof payload === 'object' && 'success' in (payload as Record<string, unknown>)) {
          return payload;
        }
        return {
          success: true,
          data: payload,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}

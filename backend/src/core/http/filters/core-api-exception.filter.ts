// RESPONSIBILITY: Canonical sanitized errors from Nest guards and controller dispatch while preserving safe errorCode, messageKey, and validationErrors.
import { Catch, HttpException, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';

import { apiFailure } from '@/core/http/services/core-api-error.service.js';
import {
  ensureRequestId,
  extractActorContext,
  extractClientIp,
  hashClientIp,
  maskClientIp,
  sanitizeLogPath,
  type LoggableRequestLike,
} from '@/core/observability/logger/core-request-log.utils.js';

const SAFE_ERROR_CODE_REGEX = /^[A-Z][A-Z0-9_]{2,63}(\.[A-Z][A-Z0-9_]{0,63}){0,4}$/;
const SAFE_MESSAGE_KEY_REGEX = /^[a-z0-9_.-]{1,120}$/i;

function defaultErrorCodeForStatus(status: number): string {
  if (status === 400) return 'VALIDATION.DTO.FAILED';
  if (status === 401) return 'AUTH.TOKEN.INVALID';
  if (status === 403) return 'AUTH.PLATFORM.FORBIDDEN';
  if (status === 404) return 'PLANS.RESOURCE.NOT_FOUND';
  if (status === 409) return 'HTTP.RESOURCE.CONFLICT';
  if (status === 413) return 'HTTP.BODY.TOO_LARGE';
  if (status === 429) return 'RATE_LIMIT.REQUEST.EXCEEDED';
  if (status === 503) return 'SYSTEM.DEPENDENCY.UNAVAILABLE';
  return 'SYSTEM.REQUEST.FAILED';
}

const UNSAFE_MESSAGE_RE =
  /(\bselect\b[\s\S]+\bfrom\b|\binsert\s+into\b|\bupdate\b[\s\S]+\bset\b|\bdelete\s+from\b|\bdrop\s+(table|index|schema|column)\b|\balter\s+table\b|\bconstraint\b|\brelation\s+"|\bsyntax error\b|\bpg_|\btypeorm\b|\bECONNREFUSED\b|postgres:\/\/|redis:\/\/|\bstack\b|\bat\s+\S+\s+\()/i;

function extractSafeDomainMessage(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 240) return null;
  if (SAFE_ERROR_CODE_REGEX.test(trimmed)) return null;
  if (UNSAFE_MESSAGE_RE.test(trimmed)) return null;
  return trimmed;
}

function extractValidationErrors(raw: unknown): ReadonlyArray<{ field: string; message: string }> | null {
  if (Array.isArray(raw)) {
    const items = raw
      .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object')
      .slice(0, 25)
      .map((entry) => ({
        field: typeof entry.field === 'string' && entry.field.trim() ? entry.field.trim().slice(0, 80) : 'request',
        message:
          typeof entry.message === 'string' && entry.message.trim()
            ? entry.message.trim().slice(0, 200)
            : 'Invalid value',
      }));
    return items.length > 0 ? Object.freeze(items) : null;
  }
  if (raw && typeof raw === 'object') {
    const items: Array<{ field: string; message: string }> = [];
    for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
      const field = key.trim().slice(0, 80) || 'request';
      const msgs = Array.isArray(val) ? val : [val];
      for (const m of msgs) {
        if (typeof m === 'string' && m.trim()) {
          items.push({ field, message: m.trim().slice(0, 200) });
          if (items.length >= 25) return Object.freeze(items);
        }
      }
    }
    return items.length > 0 ? Object.freeze(items) : null;
  }
  return null;
}

function extractMessageListErrors(rawMessage: unknown): ReadonlyArray<{ field: string; message: string }> | null {
  if (!Array.isArray(rawMessage)) return null;
  const items = rawMessage
    .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
    .slice(0, 25)
    .map((msg) => {
      const trimmed = msg.trim().slice(0, 200);
      const firstWord = trimmed.split(/\s+/)[0] ?? 'request';
      const field = /^[a-zA-Z0-9_.\[\]]{1,64}$/.test(firstWord) ? firstWord : 'request';
      return { field, message: trimmed };
    });
  return items.length > 0 ? Object.freeze(items) : null;
}

@Catch()
export class CoreApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<{
      headersSent: boolean;
      status(code: number): { json(body: unknown): void };
      setHeader(name: string, value: string): void;
    }>();
    if (response.headersSent) return;

    const request = host.switchToHttp().getRequest<LoggableRequestLike>();
    const requestId = ensureRequestId(request, response);
    let error: unknown = exception;
    let overrideErrorCode: string | null = null;
    let overrideValidationErrors: ReadonlyArray<{ field: string; message: string }> | null = null;
    let overrideMessageKey: string | null = null;
    let overrideMessage: string | null = null;

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      error = new Error(defaultErrorCodeForStatus(status));
      const payload = exception.getResponse();
      if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
        const rec = payload as Record<string, unknown>;
        if (typeof rec.errorCode === 'string' && SAFE_ERROR_CODE_REGEX.test(rec.errorCode)) {
          overrideErrorCode = rec.errorCode;
        } else if (typeof rec.message === 'string' && SAFE_ERROR_CODE_REGEX.test(rec.message)) {
          overrideErrorCode = rec.message;
        }
        if (typeof rec.messageKey === 'string' && SAFE_MESSAGE_KEY_REGEX.test(rec.messageKey)) {
          overrideMessageKey = rec.messageKey;
        }
        if (status < 500) {
          overrideMessage = extractSafeDomainMessage(rec.message);
        }
        overrideValidationErrors =
          extractValidationErrors(rec.validationErrors) ??
          (status === 400 ? extractMessageListErrors(rec.message) : null);
      } else if (typeof payload === 'string') {
        if (SAFE_ERROR_CODE_REGEX.test(payload)) overrideErrorCode = payload;
        else if (status < 500) overrideMessage = extractSafeDomainMessage(payload);
      }
    } else if (exception && typeof exception === 'object') {
      const rec = exception as Record<string, unknown>;
      const rawStatus =
        typeof rec.status === 'number'
          ? rec.status
          : typeof rec.statusCode === 'number'
            ? rec.statusCode
            : null;
      if (rec.type === 'entity.too.large' || rawStatus === 413) {
        error = new Error('HTTP.BODY.TOO_LARGE');
      } else if (rec.type === 'entity.parse.failed') {
        error = new Error('VALIDATION.DTO.FAILED');
      }
    }

    const baseBody = apiFailure(error, requestId);
    const allowOverride = baseBody.statusCode < 500 || baseBody.statusCode === 503;
    const body =
      allowOverride && (overrideErrorCode || overrideValidationErrors || overrideMessageKey || overrideMessage)
        ? Object.freeze({
            ...baseBody,
            ...(overrideMessage ? { message: overrideMessage } : {}),
            ...(overrideErrorCode ? { errorCode: overrideErrorCode } : {}),
            ...(overrideMessageKey ? { messageKey: overrideMessageKey } : {}),
            ...(baseBody.statusCode < 500 && overrideValidationErrors ? { validationErrors: overrideValidationErrors } : {}),
          })
        : baseBody;

    const path = sanitizeLogPath(request.originalUrl ?? request.url);
    const method = request.method ?? 'GET';
    const ip = extractClientIp(request);
    const actor = extractActorContext(request);
    const logMeta = {
      requestId,
      method,
      path,
      statusCode: body.statusCode,
      errorCode: body.errorCode,
      ip: maskClientIp(ip),
      ipHash: hashClientIp(ip),
      ...actor,
    };
    if (body.statusCode >= 500) {
      this.logger.error(
        {
          event: 'HTTP.UNHANDLED_ERROR',
          message: `[${requestId}] ${method} ${path} ${body.statusCode} ${body.errorCode}: ${exception instanceof Error ? exception.message : String(exception)}`,
          ...logMeta,
        },
        exception instanceof Error ? exception.stack : undefined,
      );
    } else if (body.statusCode === 401 || body.statusCode === 403 || body.statusCode === 429) {
      this.logger.warn({
        event: body.statusCode === 429 ? 'RATE_LIMIT.EXCEEDED' : 'SECURITY.ACCESS_DENIED',
        message: `[${requestId}] ${method} ${path} ${body.statusCode} ${body.errorCode}`,
        ...logMeta,
      });
    }
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Request-Id', requestId);
    response.status(body.statusCode).json(body);
  }
}

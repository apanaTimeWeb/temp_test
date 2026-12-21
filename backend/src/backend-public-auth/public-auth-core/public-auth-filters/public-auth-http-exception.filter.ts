// RESPONSIBILITY: Pure NestJS exception filter mapping public-auth HttpExceptions into canonical ApiFailure envelopes (Rule 2, Rule 28, Rule 64, Rule 98).
// FLOW: PublicAuth*Controller -> PublicAuthHttpExceptionFilter -> Canonical ApiFailure JSON response

import { randomUUID } from 'node:crypto';

import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';

import type { ApiFailure, ValidationErrorItem } from '@/core/types/api-response.types.js';

interface HttpResponseLike {
  headersSent?: boolean;
  status(code: number): { json(body: unknown): void };
  setHeader(name: string, value: string): void;
}

interface HttpRequestLike {
  headers?: Record<string, string | string[] | undefined>;
}

const CATEGORY_BY_STATUS: Readonly<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_ERROR',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.REQUEST_TIMEOUT]: 'REQUEST_TIMEOUT',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'VALIDATION_ERROR',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_SERVER_ERROR',
  [HttpStatus.BAD_GATEWAY]: 'BAD_GATEWAY',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
  [HttpStatus.GATEWAY_TIMEOUT]: 'GATEWAY_TIMEOUT',
};

const SAFE_ERROR_CODE_RE = /^[A-Z][A-Z0-9_]{1,63}(?:\.[A-Z][A-Z0-9_]{0,63}){0,4}$/;
const SAFE_MESSAGE_KEY_RE = /^[a-z0-9_.-]{1,120}$/i;

function toValidationItems(rawResponse: Record<string, unknown>): ValidationErrorItem[] | undefined {
  if (Array.isArray(rawResponse.validationErrors)) {
    const items = rawResponse.validationErrors
      .filter((item): item is { field: string; message: string } =>
        Boolean(item && typeof item === 'object' && typeof (item as { field?: unknown }).field === 'string' && typeof (item as { message?: unknown }).message === 'string'),
      )
      .map((item) => ({ field: item.field, message: item.message }));
    return items.length > 0 ? items : undefined;
  }

  if (rawResponse.fieldErrors && typeof rawResponse.fieldErrors === 'object' && !Array.isArray(rawResponse.fieldErrors)) {
    const items: ValidationErrorItem[] = [];
    for (const [field, messages] of Object.entries(rawResponse.fieldErrors as Record<string, unknown>)) {
      if (Array.isArray(messages)) {
        for (const msg of messages) {
          if (typeof msg === 'string' && msg.trim().length > 0) {
            items.push({ field, message: msg });
          }
        }
      } else if (typeof messages === 'string' && messages.trim().length > 0) {
        items.push({ field, message: messages });
      }
    }
    return items.length > 0 ? items : undefined;
  }

  if (Array.isArray(rawResponse.message)) {
    const items = rawResponse.message
      .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
      .map((entry) => {
        const firstToken = entry.trim().split(/\s+/)[0] ?? 'request';
        const field = /^[a-zA-Z_][a-zA-Z0-9_.]*$/.test(firstToken) ? firstToken : 'request';
        return { field, message: entry };
      });
    return items.length > 0 ? items : undefined;
  }

  return undefined;
}

@Catch()
export class PublicAuthHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PublicAuthHttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<HttpResponseLike>();
    const request = http.getRequest<HttpRequestLike>();
    if (response.headersSent) return;

    const rawReqId = request?.headers?.['x-request-id'];
    const requestId = (typeof rawReqId === 'string' && rawReqId.trim().length > 0) ? rawReqId.trim() : randomUUID();

    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = CATEGORY_BY_STATUS[HttpStatus.INTERNAL_SERVER_ERROR] ?? 'INTERNAL_SERVER_ERROR';
    let errorCode = 'SYSTEM.REQUEST.FAILED';
    let message = 'Request could not be completed.';
    let messageKey: string | undefined;
    let validationErrors: ValidationErrorItem[] | undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const raw = exception.getResponse();
      error = CATEGORY_BY_STATUS[statusCode] ?? 'HTTP_ERROR';

      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        const obj = raw as Record<string, unknown>;
        if (typeof obj.error === 'string' && obj.error.trim().length > 0) error = obj.error;
        if (typeof obj.errorCode === 'string' && SAFE_ERROR_CODE_RE.test(obj.errorCode.trim())) errorCode = obj.errorCode.trim();
        else if (statusCode === HttpStatus.BAD_REQUEST) errorCode = 'VALIDATION.DTO.FAILED';
        else if (statusCode === HttpStatus.UNAUTHORIZED) errorCode = 'AUTH.TOKEN.INVALID';
        else if (statusCode === HttpStatus.FORBIDDEN) errorCode = 'AUTH.PLATFORM.FORBIDDEN';
        else if (statusCode === HttpStatus.CONFLICT) errorCode = 'HTTP.RESOURCE.CONFLICT';
        else if (statusCode === HttpStatus.TOO_MANY_REQUESTS) errorCode = 'RATE_LIMIT.REQUEST.EXCEEDED';

        if (typeof obj.messageKey === 'string' && SAFE_MESSAGE_KEY_RE.test(obj.messageKey.trim())) {
          messageKey = obj.messageKey.trim();
        }
        if (typeof obj.message === 'string' && obj.message.trim().length > 0) {
          const trimmedMessage = obj.message.trim();
          message =
            statusCode >= HttpStatus.INTERNAL_SERVER_ERROR && !SAFE_ERROR_CODE_RE.test(trimmedMessage)
              ? 'Request could not be completed.'
              : trimmedMessage;
        } else if (statusCode === HttpStatus.BAD_REQUEST) {
          message = 'Validation failed. Please check the highlighted fields.';
        }
        validationErrors = toValidationItems(obj);
      } else if (typeof raw === 'string' && SAFE_ERROR_CODE_RE.test(raw.trim())) {
        errorCode = raw.trim();
      }
    } else if (exception instanceof Error) {
      this.logger.error(`[${requestId}] Unhandled exception in public-auth`, exception.stack);
    }

    const body: ApiFailure & { readonly messageKey?: string } = {
      success: false,
      message,
      data: null,
      error,
      errorCode,
      statusCode,
      requestId,
      ...(messageKey ? { messageKey } : {}),
      ...(validationErrors ? { validationErrors } : {}),
    };

    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Request-Id', requestId);
    response.status(statusCode).json(body);
  }
}

// RESPONSIBILITY: Core helper filtering unsafe 5xx/SQL/stack/dotted codes while preserving actionable 4xx backend messages.
import { StatusCodes } from 'http-status-codes';

const GENERIC_ERROR_TOKENS =
  /^(CONFLICT|BAD_REQUEST|FORBIDDEN|UNAUTHORIZED|NOT_FOUND|INTERNAL_SERVER_ERROR|SERVICE_UNAVAILABLE|UNPROCESSABLE_ENTITY|TOO_MANY_REQUESTS|ERROR|FAILED|UNKNOWN_ERROR)$/i;

const UNSAFE_TECHNICAL_PATTERNS =
  /(SELECT\s+[\s\S]{1,80}\s+FROM\s+|INSERT\s+INTO\s+|UPDATE\s+[a-z0-9_."]+\s+SET\s+|DELETE\s+FROM\s+|DROP\s+(?:TABLE|INDEX|COLUMN|SCHEMA|DATABASE)\s+|ALTER\s+(?:TABLE|INDEX|COLUMN|SCHEMA|DATABASE|TYPE)\s+|TRUNCATE\s+|violates\s+(?:unique|foreign key|check|not-null)|(?:unique|foreign key|check)\s+constraint|relation\s+"|column\s+"|duplicate key value|syntax error|stack\s*trace|TypeError:|ReferenceError:|RangeError:|ECONNREFUSED|ETIMEDOUT|PG_|SQLSTATE|QueryFailedError|\/src\/|\.ts:\d+)/i;

const DOTTED_CODE_PATTERN = /^[A-Za-z0-9_]+(?:\.[A-Za-z0-9_-]+)+$/;

/**
 * Returns a clean, human-readable backend message for client-actionable 4xx responses
 * while filtering out 5xx internals, SQL/stack leaks, and raw dotted error codes.
 */
export function resolveSafeApiErrorMessage(
  rawMessage: unknown,
  statusCode: number | undefined,
  fallback: string,
): string {
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  const msg = typeof rawMessage === 'string' ? rawMessage.trim() : '';
  if (
    msg.length < 4 ||
    msg.length > 260 ||
    GENERIC_ERROR_TOKENS.test(msg) ||
    DOTTED_CODE_PATTERN.test(msg) ||
    UNSAFE_TECHNICAL_PATTERNS.test(msg)
  ) {
    return fallback;
  }
  return msg;
}

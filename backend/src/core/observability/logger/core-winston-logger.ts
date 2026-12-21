// RESPONSIBILITY: Enterprise Winston logger factory with JSON formatting, secret redaction, and daily size/age-capped file rotation.
// FLOW: Environment config -> createCoreWinstonLogger() -> NestFactory & HTTP middleware -> Console + DailyRotateFile transports

import type { LoggerService } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'node:path';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'newpassword',
  'oldpassword',
  'authorization',
  'token',
  'accesstoken',
  'refreshtoken',
  'sessiontoken',
  'secret',
  'otp',
  'apikey',
  'xapikey',
  'privatekey',
  'jwt',
  'cookie',
  'setcookie',
  'cvv',
  'cardnumber',
  'ssn',
  'aadhaar',
  'aadhar',
  'passport',
  'email',
  'phone',
  'mobile',
]);

function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEYS.has(key.toLowerCase().replace(/[_-]/g, ''));
}

function redactSensitiveValue(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(item => redactSensitiveValue(item, depth + 1));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (isSensitiveKey(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitiveValue(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

const NOISY_NEST_BOOT_CONTEXTS = new Set([
  'RouterExplorer',
  'RoutesResolver',
  'InstanceLoader',
]);

const suppressNestBootNoiseFormat = winston.format(info => {
  if (
    process.env.LOG_VERBOSE_NEST !== 'true' &&
    info.level === 'info' &&
    typeof info.context === 'string' &&
    NOISY_NEST_BOOT_CONTEXTS.has(info.context)
  ) {
    return false;
  }
  return info;
});

const redactFormat = winston.format(info => {
  for (const [k, v] of Object.entries(info)) {
    if (isSensitiveKey(k)) {
      info[k] = '[REDACTED]';
    } else if (v !== null && typeof v === 'object') {
      info[k] = redactSensitiveValue(v, 1);
    }
  }
  if (typeof info.message === 'string') {
    info.message = info.message.replace(/(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1[REDACTED]');
  }
  return info;
});

export interface CoreWinstonLoggerOptions {
  level?: string;
  logToFile?: boolean;
  logDir?: string;
  maxSize?: string;
  maxFiles?: string;
  errorMaxFiles?: string;
  jsonConsole?: boolean;
}

/**
 * Builds a production-grade NestJS LoggerService backed by Winston with:
 * - Structured JSON logs (with sensitive field redaction)
 * - Automatic size & age-based log rotation (`maxSize` + `maxFiles` auto-cleanup + `.gz` compression)
 */
export function createCoreWinstonLogger(options: CoreWinstonLoggerOptions = {}): LoggerService {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const level = options.level ?? process.env.LOG_LEVEL ?? (nodeEnv === 'production' ? 'info' : 'debug');
  const logToFile =
    options.logToFile ?? (process.env.LOG_TO_FILE ? process.env.LOG_TO_FILE === 'true' : nodeEnv !== 'test');
  const logDir = path.resolve(options.logDir ?? process.env.LOG_DIR ?? 'logs');
  const maxSize = options.maxSize ?? process.env.LOG_MAX_SIZE ?? '20m';
  const maxFiles = options.maxFiles ?? process.env.LOG_MAX_FILES ?? '14d';
  const errorMaxFiles = options.errorMaxFiles ?? process.env.LOG_ERROR_MAX_FILES ?? '30d';
  const jsonConsole = options.jsonConsole ?? (process.env.LOG_FORMAT === 'json' || nodeEnv === 'production');

  const baseFormats = [
    suppressNestBootNoiseFormat(),
    redactFormat(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
    winston.format.errors({ stack: true }),
  ];

  const consoleFormat = jsonConsole
    ? winston.format.combine(...baseFormats, winston.format.json())
    : winston.format.combine(
        ...baseFormats,
        winston.format.colorize({ all: true }),
        winston.format.printf(({ timestamp, level: lvl, context, message, stack, ...meta }) => {
          const ctx = typeof context === 'string' && context.length > 0 ? `[${context}] ` : '';
          const metaKeys = Object.keys(meta);
          const metaStr = metaKeys.length > 0 ? ` ${JSON.stringify(meta)}` : '';
          const traceStr = typeof stack === 'string' && stack.length > 0 ? `\n${stack}` : '';
          return `${String(timestamp)} ${String(lvl)} ${ctx}${String(message)}${metaStr}${traceStr}`;
        }),
      );

  const transports: winston.transport[] = [
    new winston.transports.Console({
      level,
      format: consoleFormat,
    }),
  ];

  if (logToFile) {
    const fileFormat = winston.format.combine(...baseFormats, winston.format.json());

    transports.push(
      new DailyRotateFile({
        dirname: logDir,
        filename: 'app-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        zippedArchive: true,
        maxSize,
        maxFiles,
        level,
        format: fileFormat,
      }),
      new DailyRotateFile({
        dirname: logDir,
        filename: 'error-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        zippedArchive: true,
        maxSize,
        maxFiles: errorMaxFiles,
        level: 'error',
        format: fileFormat,
      }),
    );
  }

  return WinstonModule.createLogger({
    level,
    defaultMeta: { service: 'library-os-backend', env: nodeEnv },
    transports,
  });
}

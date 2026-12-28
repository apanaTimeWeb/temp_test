// RESPONSIBILITY: Env-gated SMS/Push webhook transport adapters and external transport readiness probe.
// FLOW: Notification dispatchers -> sendSmsViaWebhook / sendPushViaWebhook -> configured HTTP(S) webhook (or PROVIDER_NOT_CONFIGURED)

import {
  isWhatsappCloudConfigured,
  type ExternalTransportResult,
  type TransportFetchFn,
} from '@/core/notifications/adapters/core-whatsapp-cloud.adapter.js';
import { isSmtpConfigured } from '@/core/notifications/adapters/core-smtp-mailer.adapter.js';

const REQUEST_TIMEOUT_MS = 10_000;
const ALLOWED_PHONE_CHARS = /^\+?[\d\s()-]+$/;
const E164_DIGITS_REGEX = /^\d{7,15}$/;
const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NOT_CONFIGURED: ExternalTransportResult = { ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null };

export interface SendSmsWebhookParams {
  readonly to: string;
  readonly text: string;
  readonly fetchFn?: TransportFetchFn;
  readonly env?: NodeJS.ProcessEnv;
}

export interface SendPushWebhookParams {
  readonly to: string;
  readonly title: string;
  readonly body: string;
  readonly data?: Readonly<Record<string, string>>;
  readonly fetchFn?: TransportFetchFn;
  readonly env?: NodeJS.ProcessEnv;
}

export interface SendEmailWebhookParams {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly fetchFn?: TransportFetchFn;
  readonly env?: NodeJS.ProcessEnv;
}

export interface ExternalTransportReadiness {
  readonly whatsappCloud: boolean;
  readonly whatsappWebhook: boolean;
  readonly sms: boolean;
  readonly push: boolean;
  readonly email: boolean;
}

function readEnv(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key];
  return typeof value === 'string' ? value.trim() : '';
}

function isHttpUrl(raw: string, env: NodeJS.ProcessEnv = process.env): boolean {
  try {
    const { protocol, hostname } = new URL(raw);
    if (protocol === 'https:') return true;
    const isProd = readEnv(env, 'NODE_ENV').toLowerCase() === 'production';
    const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '[::1]';
    return protocol === 'http:' && !isProd && isLocalHost;
  } catch {
    return false;
  }
}

function extractMessageId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  for (const key of ['providerMessageId', 'messageId', 'id']) {
    const value = record[key];
    if (typeof value === 'string' && value.trim().length > 0) return value.trim();
  }
  return null;
}

async function postJsonWebhook(
  url: string,
  apiKey: string,
  payload: Record<string, unknown>,
  fetchFn?: TransportFetchFn,
  env: NodeJS.ProcessEnv = process.env,
): Promise<ExternalTransportResult> {
  if (!url || !apiKey || !isHttpUrl(url, env)) return NOT_CONFIGURED;
  try {
    const response = await (fetchFn ?? fetch)(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) return { ok: false, status: `HTTP_${response.status}`, providerMessageId: null };
    const body: unknown = await response.json().catch(() => null);
    return { ok: true, status: 'SENT', providerMessageId: extractMessageId(body) };
  } catch {
    return { ok: false, status: 'NETWORK_ERROR', providerMessageId: null };
  }
}

/** Sends an SMS via configured webhook; returns PROVIDER_NOT_CONFIGURED when env vars are unset. */
export async function sendSmsViaWebhook(params: SendSmsWebhookParams): Promise<ExternalTransportResult> {
  const env = params.env ?? process.env;
  const url = readEnv(env, 'SMS_WEBHOOK_URL');
  const apiKey = readEnv(env, 'SMS_API_KEY');
  if (!url || !apiKey || !isHttpUrl(url, env)) return NOT_CONFIGURED;
  const trimmed = params.to.trim();
  const digits = ALLOWED_PHONE_CHARS.test(trimmed) ? trimmed.replace(/\D/g, '') : '';
  if (!E164_DIGITS_REGEX.test(digits)) return { ok: false, status: 'INVALID_RECIPIENT', providerMessageId: null };
  return postJsonWebhook(url, apiKey, { to: digits, text: params.text }, params.fetchFn, env);
}

/** Sends a Push notification via configured webhook; returns PROVIDER_NOT_CONFIGURED when env vars are unset. */
export async function sendPushViaWebhook(params: SendPushWebhookParams): Promise<ExternalTransportResult> {
  const env = params.env ?? process.env;
  const url = readEnv(env, 'PUSH_WEBHOOK_URL');
  const apiKey = readEnv(env, 'PUSH_API_KEY');
  if (!url || !apiKey || !isHttpUrl(url, env)) return NOT_CONFIGURED;
  const token = params.to.trim();
  if (!token) return { ok: false, status: 'INVALID_RECIPIENT', providerMessageId: null };
  const payload = { to: token, title: params.title, body: params.body, ...(params.data ? { data: params.data } : {}) };
  return postJsonWebhook(url, apiKey, payload, params.fetchFn, env);
}

/** Sends an Email via configured webhook; returns PROVIDER_NOT_CONFIGURED when env vars are unset. */
export async function sendEmailViaWebhook(params: SendEmailWebhookParams): Promise<ExternalTransportResult> {
  const env = params.env ?? process.env;
  const url = readEnv(env, 'EMAIL_WEBHOOK_URL');
  const apiKey = readEnv(env, 'EMAIL_API_KEY');
  if (!url || !apiKey || !isHttpUrl(url, env)) return NOT_CONFIGURED;
  const to = params.to.trim();
  if (!to || !SIMPLE_EMAIL_REGEX.test(to)) return { ok: false, status: 'INVALID_RECIPIENT', providerMessageId: null };
  return postJsonWebhook(url, apiKey, { to, subject: params.subject, text: params.text }, params.fetchFn, env);
}

/** Reports per-channel configuration readiness strictly from environment variables (never leaks secrets). */
export function getExternalTransportReadiness(env: NodeJS.ProcessEnv = process.env): ExternalTransportReadiness {
  return {
    whatsappCloud: isWhatsappCloudConfigured(env),
    whatsappWebhook: (readEnv(env, 'WHATSAPP_WEBHOOK_APP_SECRET') || readEnv(env, 'WHATSAPP_APP_SECRET')).length > 0,
    sms: readEnv(env, 'SMS_WEBHOOK_URL').length > 0 && readEnv(env, 'SMS_API_KEY').length > 0,
    push: readEnv(env, 'PUSH_WEBHOOK_URL').length > 0 && readEnv(env, 'PUSH_API_KEY').length > 0,
    email:
      (readEnv(env, 'EMAIL_WEBHOOK_URL').length > 0 && readEnv(env, 'EMAIL_API_KEY').length > 0) ||
      isSmtpConfigured(env),
  };
}

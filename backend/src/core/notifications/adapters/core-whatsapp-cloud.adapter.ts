// RESPONSIBILITY: Env-gated WhatsApp Cloud API adapter with fail-closed validation and zero fake sends.
// FLOW: Notification dispatchers -> sendWhatsappCloudMessage -> Meta Graph API /messages (or PROVIDER_NOT_CONFIGURED)

const DEFAULT_API_VERSION = 'v21.0';
const DEFAULT_GRAPH_BASE_URL = 'https://graph.facebook.com';
const REQUEST_TIMEOUT_MS = 10_000;
const ALLOWED_PHONE_CHARS = /^\+?[\d\s()-]+$/;
const E164_DIGITS_REGEX = /^\d{7,15}$/;

export type TransportFetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export interface ExternalTransportResult {
  readonly ok: boolean;
  readonly status: string;
  readonly providerMessageId: string | null;
}

export interface SendWhatsappCloudParams {
  readonly to: string;
  readonly text: string;
  readonly templateName?: string;
  readonly fetchFn?: TransportFetchFn;
  readonly env?: NodeJS.ProcessEnv;
}

function readEnvValue(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key];
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeRecipientDigits(raw: string): string | null {
  const trimmed = raw.trim();
  if (!ALLOWED_PHONE_CHARS.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, '');
  return E164_DIGITS_REGEX.test(digits) ? digits : null;
}

function extractProviderMessageId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const messages = (payload as { readonly messages?: unknown }).messages;
  if (!Array.isArray(messages) || messages.length === 0) return null;
  const first = messages[0];
  if (!first || typeof first !== 'object') return null;
  const id = (first as { readonly id?: unknown }).id;
  return typeof id === 'string' && id.trim().length > 0 ? id.trim() : null;
}

/** Returns true only when required WhatsApp Cloud API credentials are configured in env. */
export function isWhatsappCloudConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return (
    readEnvValue(env, 'WHATSAPP_ACCESS_TOKEN').length > 0 &&
    readEnvValue(env, 'WHATSAPP_PHONE_NUMBER_ID').length > 0
  );
}

/** Sends a WhatsApp Cloud API message when configured; strictly fails closed otherwise. */
export async function sendWhatsappCloudMessage(
  params: SendWhatsappCloudParams,
): Promise<ExternalTransportResult> {
  const env = params.env ?? process.env;
  const accessToken = readEnvValue(env, 'WHATSAPP_ACCESS_TOKEN');
  const phoneNumberId = readEnvValue(env, 'WHATSAPP_PHONE_NUMBER_ID');
  if (!accessToken || !phoneNumberId) {
    return { ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null };
  }

  const recipient = normalizeRecipientDigits(params.to);
  if (!recipient) {
    return { ok: false, status: 'INVALID_RECIPIENT', providerMessageId: null };
  }

  const apiVersion = readEnvValue(env, 'WHATSAPP_API_VERSION') || DEFAULT_API_VERSION;
  const baseUrl = (readEnvValue(env, 'WHATSAPP_GRAPH_BASE_URL') || DEFAULT_GRAPH_BASE_URL).replace(/\/+$/, '');
  const endpoint = `${baseUrl}/${encodeURIComponent(apiVersion)}/${encodeURIComponent(phoneNumberId)}/messages`;

  const templateName = params.templateName?.trim();
  const body = templateName
    ? {
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'template',
        template: { name: templateName, language: { code: 'en' } },
      }
    : {
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'text',
        text: { body: params.text },
      };

  const fetchImpl = params.fetchFn ?? fetch;
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return { ok: false, status: `HTTP_${response.status}`, providerMessageId: null };
    }

    const payload: unknown = await response.json().catch(() => null);
    const providerMessageId = extractProviderMessageId(payload);
    if (!providerMessageId) {
      return { ok: false, status: 'INVALID_PROVIDER_RESPONSE', providerMessageId: null };
    }

    return { ok: true, status: 'SENT', providerMessageId };
  } catch {
    return { ok: false, status: 'NETWORK_ERROR', providerMessageId: null };
  }
}

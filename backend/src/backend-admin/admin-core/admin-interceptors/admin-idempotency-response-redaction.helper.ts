// RESPONSIBILITY: Deep-redacts secret-bearing response fields before durable idempotency persistence (AD-U28-B05).
// FLOW: AdminCoreIdempotencyInterceptor -> redactIdempotencyResponsePayload -> public.idempotency_keys.response_payload

const SENSITIVE_IDEMPOTENCY_RESPONSE_KEYS = new Set([
    'temporarypassword',
    'temporary_password',
    'temppassword',
    'temp_password',
    'password',
    'passwordhash',
    'password_hash',
    'token',
    'accesstoken',
    'access_token',
    'refreshtoken',
    'refresh_token',
    'secret',
    'otp',
    'mfasecret',
    'mfa_secret',
    'api_key',
    'apikey',
    'private_key',
    'client_secret',
    'reset_token',
    'authorization',
    'cookie',
]);

export const REDACTED_IDEMPOTENCY_VALUE = '[REDACTED]';

/**
 * Deep-walks objects/arrays and replaces any value whose key is on the deny-list with `[REDACTED]`.
 * Applied unconditionally to every persisted idempotency response payload.
 */
export function redactIdempotencyResponsePayload(body: unknown): unknown {
    if (Array.isArray(body)) return body.map((item) => redactIdempotencyResponsePayload(item));
    if (!body || typeof body !== 'object') return body;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
        out[key] = SENSITIVE_IDEMPOTENCY_RESPONSE_KEYS.has(key.toLowerCase())
            ? REDACTED_IDEMPOTENCY_VALUE
            : redactIdempotencyResponsePayload(value);
    }
    return out;
}

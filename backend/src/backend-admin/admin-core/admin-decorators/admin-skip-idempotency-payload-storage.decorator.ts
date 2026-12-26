// RESPONSIBILITY: Marks a mutation handler whose response carries a one-time secret that must never be persisted or replayed (AD-U28-B05).
// FLOW: admin-staff-directory-command.controller.ts -> Reflector in AdminCoreIdempotencyInterceptor

import { SetMetadata } from '@nestjs/common';

export const SKIP_IDEMPOTENCY_PAYLOAD_STORAGE_KEY = 'admin:idempotency:skip_payload_storage';

/**
 * When applied to a handler, the idempotency row is still reserved and completed (key semantics preserved),
 * but no response body is persisted and a replay returns 409 instead of re-serving a one-time secret.
 */
export const SkipIdempotencyPayloadStorage = (): MethodDecorator & ClassDecorator =>
    SetMetadata(SKIP_IDEMPOTENCY_PAYLOAD_STORAGE_KEY, true);

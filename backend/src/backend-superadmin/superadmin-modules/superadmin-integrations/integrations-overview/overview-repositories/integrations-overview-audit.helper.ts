// RESPONSIBILITY: Shared transactional helper recording public.audit_logs and public.outbox_events plus PG error code helper for integrations-overview mutations.
// FLOW: Integrations repositories -> integrations-overview-audit.helper -> PostgreSQL

import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';

export interface IntegrationsMutationAuditInput {
  readonly actorId?: string;
  readonly actorRole?: string;
  readonly operation: string;
  readonly eventType: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly reason?: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
  readonly payload?: Record<string, unknown>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function toNullableUuid(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export function extractPgCode(error: unknown): string | undefined {
  const rec = error as { code?: unknown; driverError?: { code?: unknown } } | null;
  const code = rec?.code ?? rec?.driverError?.code;
  return typeof code === 'string' ? code : undefined;
}

export function formatIntegrationsZodIssues(error: { issues?: ReadonlyArray<{ path?: ReadonlyArray<PropertyKey>; message?: string }> }): string {
  const parts = (error.issues ?? []).slice(0, 5).map((issue) => {
    const field = (issue.path ?? []).map(String).filter(Boolean).join('.');
    return field ? `${field}: ${issue.message ?? 'Invalid value'}` : (issue.message ?? 'Invalid value');
  });
  return parts.length > 0 ? parts.join('; ') : 'Invalid integrations request payload.';
}

export async function runInIntegrationsTransaction<T>(
  ds: DataSource,
  work: (exec: (sql: string, params?: unknown[]) => Promise<unknown>) => Promise<T>,
): Promise<T> {
  if (typeof ds.transaction === 'function') {
    return ds.transaction(async (manager) =>
      work((sql: string, params?: unknown[]) => manager.query(sql, params)),
    );
  }
  return work((sql: string, params?: unknown[]) => ds.query(sql, params));
}

export async function appendIntegrationsAuditAndOutbox(
  exec: (sql: string, params?: unknown[]) => Promise<unknown>,
  input: IntegrationsMutationAuditInput,
): Promise<void> {
  const outboxId = randomUUID();
  await exec(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, reason, detail,
       old_value, new_value, created_at
     ) VALUES ($1::uuid, $2::uuid, $3, $4, NOW(), $5, $6, $7::text, $8::uuid, $9, $10, $11::jsonb, $12::jsonb, NOW())`,
    [
      randomUUID(),
      toNullableUuid(input.actorId),
      input.actorRole ?? 'SUPERADMIN',
      input.operation,
      'SUCCESS',
      input.resourceType,
      input.resourceId,
      randomUUID(),
      input.reason ?? `${input.operation} on ${input.resourceType}:${input.resourceId}`,
      JSON.stringify({ resourceId: input.resourceId, actorId: input.actorId ?? '' }),
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      input.newValue ? JSON.stringify(input.newValue) : null,
    ],
  );

  await exec(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6, NOW(), $7, $8)`,
    [
      outboxId,
      randomUUID(),
      input.eventType,
      toNullableUuid(input.resourceId) ?? outboxId,
      JSON.stringify(input.payload ?? input.newValue ?? { resourceId: input.resourceId }),
      1,
      0,
      'PENDING',
    ],
  );
}

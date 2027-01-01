// RESPONSIBILITY: Zero-business reusable helper enforcing SaaS plan storage_limit_bytes across tenant file upload handlers.
// FLOW: Any tenant upload helper -> core-storage-quota.helper.ts -> PostgreSQL (superadmin_saas_subscriptions, superadmin_saas_plans) + disk usage scan

import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

import { ConflictException } from '@nestjs/common';

import { resolveUploadRoot } from '@/core/storage/core-local-file-storage.service.js';

import type { EntityManager } from 'typeorm';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function computeDirBytes(rootDir: string): Promise<number> {
  let total = 0;
  let entries;
  try {
    entries = await readdir(rootDir, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      total += await computeDirBytes(full);
    } else if (entry.isFile()) {
      try {
        total += (await stat(full)).size;
      } catch {
        // Ignore transient vanished temp file.
      }
    }
  }
  return total;
}

/** Computes actual on-disk bytes stored inside a tenant's scoped local uploads folder (returns `0n` for invalid UUID or absent directory). */
export async function getCoreLibraryStorageUsedBytes(libraryId: string): Promise<bigint> {
  const cleanId = libraryId.trim();
  if (!UUID_RE.test(cleanId)) return 0n;
  const libRoot = path.resolve(resolveUploadRoot(), 'libraries', cleanId);
  return BigInt(await computeDirBytes(libRoot));
}

/**
 * Checks whether adding `incomingBytes` to the tenant's disk folder would exceed its active SaaS plan `storage_limit_bytes`.
 * Throws a typed `ConflictException` (`QUOTA.STORAGE_LIMIT.EXCEEDED`) when the cap would be breached.
 */
export async function assertCoreLibraryStorageQuota(
  manager: Pick<EntityManager, 'query'>,
  libraryId: string,
  incomingBytes: number,
  onExceeded?: () => Error,
): Promise<void> {
  const cleanId = libraryId.trim();
  if (!UUID_RE.test(cleanId) || incomingBytes <= 0) return;

  const rows = (await manager.query(
    `SELECT p.storage_limit_bytes::text AS limit_bytes
       FROM public.superadmin_saas_subscriptions s
       JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
      WHERE s.library_id = $1::uuid
        AND s.status IN ('ACTIVE', 'TRIAL', 'PAST_DUE', 'GRACE_PERIOD')
        AND s.deleted_at IS NULL
      ORDER BY s.created_at DESC
      LIMIT 1`,
    [cleanId],
  )) as Array<{ limit_bytes?: string | null }>;

  const rawLimit = rows[0]?.limit_bytes;
  if (!rawLimit) return;
  const limitBytes = BigInt(rawLimit);
  if (limitBytes <= 0n) return;

  const usedBytes = await getCoreLibraryStorageUsedBytes(cleanId);
  if (usedBytes + BigInt(incomingBytes) > limitBytes) {
    if (onExceeded) throw onExceeded();
    throw new ConflictException({
      error: 'CONFLICT',
      errorCode: 'QUOTA.STORAGE_LIMIT.EXCEEDED',
      messageKey: 'QUOTA.STORAGE_LIMIT.EXCEEDED',
      message: 'QUOTA.STORAGE_LIMIT.EXCEEDED: Plan storage quota exceeded. Upgrade your plan to upload more files.',
    });
  }
}

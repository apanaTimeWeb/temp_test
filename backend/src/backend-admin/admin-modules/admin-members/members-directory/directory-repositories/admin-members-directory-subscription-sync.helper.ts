// RESPONSIBILITY: Atomic synchronization helper keeping public.manager_member_subscriptions aligned with admin_members updates and waivers.
// FLOW: admin-members-directory-write/ledger.repository.ts -> admin-members-directory-subscription-sync.helper.ts -> PostgreSQL

import type { EntityManager } from 'typeorm';
import type { MemberUpdatePatch } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types.js';

export function mapMemberStatusToSubscriptionStatus(status?: string): string | null {
  if (!status) return null;
  const upper = status.trim().toUpperCase();
  if (upper === 'ACTIVE' || upper === 'EXPIRED' || upper === 'SUSPENDED') return upper;
  if (upper === 'BLOCKED') return 'SUSPENDED';
  return null;
}

export async function syncSubscriptionOnMemberUpdate(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  patch: MemberUpdatePatch,
): Promise<void> {
  const mappedStatus = mapMemberStatusToSubscriptionStatus(patch.status);
  const planId = patch.planId ?? null;
  const shiftId = patch.shiftId ?? null;
  const expiryDate = patch.expiryDate ?? null;
  if (!planId && !shiftId && !expiryDate && !mappedStatus) return;

  await manager.query(
    `UPDATE public.manager_member_subscriptions
        SET plan_id = COALESCE($4::uuid, plan_id),
            shift_id = COALESCE($5::uuid, shift_id),
            end_date = COALESCE($6::date, end_date),
            status = COALESCE($7::public.manager_member_subscriptions_status_enum, status),
            revision = revision + 1,
            updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND branch_id = $2::uuid
        AND id = (
          SELECT id FROM public.manager_member_subscriptions
           WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
             AND status::text <> 'CANCELLED' AND deleted_at IS NULL
           ORDER BY created_at DESC, id DESC LIMIT 1
        )`,
    [libraryId, branchId, memberId, planId, shiftId, expiryDate, mappedStatus],
  );
}

export async function syncSubscriptionOnWaiverGrant(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  amountMinor: string,
): Promise<void> {
  await manager.query(
    `UPDATE public.manager_member_subscriptions
        SET discount_minor = discount_minor + $4::bigint,
            due_amount_minor = GREATEST(0, due_amount_minor - $4::bigint),
            revision = revision + 1,
            updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND branch_id = $2::uuid
        AND id = (
          SELECT id FROM public.manager_member_subscriptions
           WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
             AND status::text IN ('ACTIVE', 'EXPIRED', 'SUSPENDED') AND deleted_at IS NULL
           ORDER BY created_at DESC, id DESC LIMIT 1
        )`,
    [libraryId, branchId, memberId, amountMinor],
  );
}

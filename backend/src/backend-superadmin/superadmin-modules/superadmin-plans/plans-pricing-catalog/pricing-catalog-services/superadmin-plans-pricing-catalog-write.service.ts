// RESPONSIBILITY: Conditional owner-local command orchestration; never registered as a public API.
// FLOW: SuperadminPlansPricingCatalogActivationService -> SuperadminPlansPricingCatalogWriteService -> Repository | CommandAuthority | RetryTransaction | CommandPolicy | CommandEffects

// Required host adapters are explicit dependencies, not fabricated production permissions or event contracts.

import { createHash } from 'node:crypto';

import { InternalServerErrorException } from '@nestjs/common';
import { syncPlanCapabilitiesToFeatureRecords } from '@/core/feature-governance/core-plan-capability-sync.helper.js';

import { own, uuid, validatePlanDraft, type PlanSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';

import type { SuperadminPlansPricingCatalogWriteRepository, WriteTransaction, WriteReceipt } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-write.repository.js';

type Operation = 'CREATE' | 'REPLACE';
type Candidate = Readonly<Omit<PlanSnapshot, 'id' | 'revision'>>;
type Target = Readonly<{operation: Operation; id: string | null; expectedRevision: number | null}>;
type Grant = Readonly<{actorId: string; scopeKey: string; requestId: string}>;
export interface CommandAuthority { authorize(target: Target): Promise<unknown>; }
export interface RetryTransaction {
  run(identity: {actorId: string; scopeKey: string; operation: string; key: string; fingerprint: string}, work: (transaction: WriteTransaction) => Promise<WriteReceipt>): Promise<WriteReceipt>;
}
export interface CommandPolicy {
  // Must verify authoritative lifecycle and transaction-bound authorization; no network effects under lock.
  check(transaction: WriteTransaction, context: Readonly<{target: Target; grant: Grant; current: PlanSnapshot | null; candidate: Candidate}>): Promise<unknown>;
}
export interface CommandEffects {
  // Must durably write audit and required outbox within this exact transaction; no direct publishing.
  record(transaction: WriteTransaction, context: Readonly<{target: Target; grant: Grant; current: PlanSnapshot | null; candidate: Candidate; receipt: WriteReceipt}>): Promise<unknown>;
}
type Repository = Pick<SuperadminPlansPricingCatalogWriteRepository, 'insert' | 'replace' | 'lockCurrent'>;
const v4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const error = 'PLANS.COMMAND.INVALID';
// Validation-only identity; never persisted, exposed to a client, or used as an idempotency scope.
const validationId = '00000000-0000-4000-8000-000000000000';
function candidateFor(target: Target, draft: unknown): Candidate {
  const {id: _id, revision: _revision, ...candidate} = validatePlanDraft(target.id ?? validationId, target.expectedRevision ?? 0, draft);
  return Object.freeze(candidate);
}
function persistenceDraft(c: Candidate): Record<string, unknown> {
  return {name: c.name, currency: c.currency, monthly_minor: c.monthlyMinor, yearly_minor: c.yearlyMinor, half_yearly_minor: c.halfYearlyMinor, branch_limit: c.branchLimit, member_limit: c.memberLimit, admin_limit: c.adminLimit, staff_limit: c.staffLimit, seat_limit: c.seatLimit, locker_limit: c.lockerLimit, sms_credits: c.smsCredits, whatsapp_credits: c.whatsappCredits, storage_limit_bytes: c.storageLimitBytes, api_access: c.apiAccess, export_access: c.exportAccess, advanced_reports: c.advancedReports, free_trial: c.freeTrial, trial_days: c.trialDays, backup_policy: c.backupPolicy, support_level: c.supportLevel, tier_type: c.tierType, is_popular: c.isPopular, active: c.active};
}
function grantFor(value: unknown, target: Target): Grant {
  const err = 'PLANS.COMMAND.FORBIDDEN';
  const actorId = own(value, 'actorId', err), scopeKey = own(value, 'scopeKey', err), requestId = own(value, 'requestId', err);
  if (!uuid(actorId) || !uuid(scopeKey) || !uuid(requestId) || own(value, 'allowed', err) !== true || own(value, 'operation', err) !== target.operation || own(value, 'resourceId', err) !== target.id) throw new InternalServerErrorException(err);
  return Object.freeze({actorId, scopeKey, requestId});
}
function receiptFor(value: unknown, target: Target): WriteReceipt {
  const err = 'PLANS.COMMAND.RESULT_INVALID';
  const id = own(value, 'id', err), revision = own(value, 'revision', err);
  if (!uuid(id) || revision !== (target.expectedRevision === null ? 0 : target.expectedRevision + 1) || (target.id !== null && id !== target.id)) throw new InternalServerErrorException(err);
  return Object.freeze({id, revision: revision as number});
}
/**
 * superadmin-plans-pricing-catalog-write.service implementation.
 */
export class SuperadminPlansPricingCatalogWriteService {
  constructor(private readonly repository: Repository, private readonly authority: CommandAuthority, private readonly retry: RetryTransaction, private readonly policy: CommandPolicy, private readonly effects: CommandEffects) {}
  /**
   * @description Executes create operation.
   * @returns Promise resolving to the operation result.
   */
  async create(key: unknown, draft: unknown): Promise<WriteReceipt> {
    return this.execute(Object.freeze({operation: 'CREATE', id: null, expectedRevision: null}), key, draft);
  }
  /**
   * @description Executes replace operation.
   * @returns Promise resolving to the operation result.
   */
  async replace(id: unknown, expectedRevision: unknown, key: unknown, draft: unknown): Promise<WriteReceipt> {
    if (!uuid(id) || typeof expectedRevision !== 'number' || !Number.isInteger(expectedRevision) || expectedRevision < 0 || expectedRevision >= 2147483647) throw new InternalServerErrorException(error);
    return this.execute(Object.freeze({operation: 'REPLACE', id, expectedRevision}), key, draft);
  }
  private async execute(target: Target, key: unknown, draft: unknown): Promise<WriteReceipt> {
    if (typeof key !== 'string' || !v4.test(key)) throw new InternalServerErrorException(error);
    // Snapshot scalar data before any await. Canonical mapper orders keys and preserves exact numeric strings.
    const candidate = candidateFor(target, draft);
    const fingerprint = createHash('sha256').update(JSON.stringify({target, candidate})).digest('hex');
    const grant = grantFor(await this.authority.authorize(target), target);
    const result = await this.retry.run({actorId: grant.actorId, scopeKey: grant.scopeKey, operation: 'plans.catalog.' + target.operation.toLowerCase(), key, fingerprint}, async transaction => {
      if (transaction.queryRunner?.isTransactionActive !== true) throw new InternalServerErrorException('PLANS.COMMAND.TRANSACTION_REQUIRED');
      const current = target.id === null ? null : await this.repository.lockCurrent(transaction, target.id, target.expectedRevision);
      if (transaction.queryRunner?.isTransactionActive !== true) throw new InternalServerErrorException('PLANS.COMMAND.TRANSACTION_REQUIRED');
      if (target.id !== null && (current === null || current.id !== target.id || current.revision !== target.expectedRevision)) throw new InternalServerErrorException('PLANS.COMMAND.RESULT_INVALID');
      const context = Object.freeze({target, grant, current, candidate});
      if (await this.policy.check(transaction, context) !== true) throw new InternalServerErrorException('PLANS.COMMAND.POLICY_DENIED');
      if (transaction.queryRunner?.isTransactionActive !== true) throw new InternalServerErrorException('PLANS.COMMAND.TRANSACTION_REQUIRED');
      const receipt = receiptFor(target.id === null ? await this.repository.insert(transaction, persistenceDraft(candidate)) : await this.repository.replace(transaction, target.id, target.expectedRevision, persistenceDraft(candidate)), target);
      if (transaction.queryRunner?.isTransactionActive !== true) throw new InternalServerErrorException('PLANS.COMMAND.TRANSACTION_REQUIRED');
      await syncPlanCapabilitiesToFeatureRecords(transaction, candidate.tierType, { apiAccess: candidate.apiAccess, exportAccess: candidate.exportAccess, advancedReports: candidate.advancedReports });
      if (await this.effects.record(transaction, Object.freeze({...context, receipt})) !== true) throw new InternalServerErrorException('PLANS.COMMAND.EFFECTS_REQUIRED');
      if (transaction.queryRunner?.isTransactionActive !== true) throw new InternalServerErrorException('PLANS.COMMAND.TRANSACTION_REQUIRED');
      return receipt;
    });
    // Matching retries are authorized again above; they return the durable receipt without duplicating effects.
    return receiptFor(result, target);
  }
}

// RESPONSIBILITY: Idempotent projector mapping high/medium-risk Admin domain outbox events into public.admin_security_fraud_alerts (S30 #1b).
// FLOW: CoreAdminDomainEventConsumerService -> CoreAdminFraudAlertProjectorService -> PostgreSQL (ON CONFLICT DO NOTHING)

import { createHash } from 'node:crypto';
import { Logger } from '@nestjs/common';

import type { DataSource } from 'typeorm';
import type { ClaimedAdminDomainEvent } from '@/core/event-infrastructure/repositories/core-admin-domain-dispatch.repository.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface CoreAdminFraudAlertProjectorOptions {
  readonly dataSource?: DataSource | null;
  readonly logger?: Pick<Logger, 'warn'>;
}

interface FraudAlertRule {
  readonly severity: 'LOW_RISK' | 'MEDIUM_RISK' | 'HIGH_RISK';
  readonly entityType: 'FEE_DISCOUNT' | 'SEAT_STATUS' | 'PAYMENT' | 'SECURITY_DEPOSIT' | 'EXPENSE_OVERRIDE';
  readonly actionTitle: string;
}

const FRAUD_ALERT_RULES: Readonly<Record<string, FraudAlertRule>> = {
  'FINANCE.PAYMENT.REVERSED': { severity: 'HIGH_RISK', entityType: 'PAYMENT', actionTitle: 'Payment reversed' },
  'FINANCE.REFUND.CREATED': { severity: 'MEDIUM_RISK', entityType: 'PAYMENT', actionTitle: 'Refund processed' },
  'FINANCE.AUTO_SUSPEND.EXECUTED': { severity: 'MEDIUM_RISK', entityType: 'SEAT_STATUS', actionTitle: 'Member auto-suspended' },
  'FINANCE.REFERRAL.VOUCHER_ISSUED': { severity: 'LOW_RISK', entityType: 'FEE_DISCOUNT', actionTitle: 'Referral voucher issued' },
  'ASSETS.REGISTER.DELETED': { severity: 'MEDIUM_RISK', entityType: 'EXPENSE_OVERRIDE', actionTitle: 'Asset soft-deleted' },
  'ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED': { severity: 'HIGH_RISK', entityType: 'SEAT_STATUS', actionTitle: 'Other sessions revoked' },
  'ADMIN.MEMBERS_DIRECTORY.WAIVER_GRANTED': { severity: 'MEDIUM_RISK', entityType: 'FEE_DISCOUNT', actionTitle: 'Fee waiver granted' },
  'ADMIN.SEATS_MATRIX.SEAT_VACATED': { severity: 'MEDIUM_RISK', entityType: 'SEAT_STATUS', actionTitle: 'Seat force-vacated' },
  'ADMIN.SEATS_MATRIX.STATUS_UPDATED': { severity: 'LOW_RISK', entityType: 'SEAT_STATUS', actionTitle: 'Seat status overridden' },
  'FINANCE.SECURITY_DEPOSIT.SETTLED': { severity: 'MEDIUM_RISK', entityType: 'SECURITY_DEPOSIT', actionTitle: 'Security deposit settled/forfeited' },
  'ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED': { severity: 'HIGH_RISK', entityType: 'EXPENSE_OVERRIDE', actionTitle: 'Settlement discrepancy flagged' },
  'ACCOUNTING.EXPENSE.REJECTED': { severity: 'LOW_RISK', entityType: 'EXPENSE_OVERRIDE', actionTitle: 'Expense request rejected' },
  'ADMIN.MEMBERS_BLACKLIST.BLACKLISTED': { severity: 'HIGH_RISK', entityType: 'SEAT_STATUS', actionTitle: 'Member blacklisted' },
};

/** Derives a deterministic RFC-4122 UUID so repeated event deliveries stay idempotent without schema DDL. */
export function deriveProjectedFraudAlertId(eventId: string): string {
  const bytes = createHash('sha256').update(`admin_fraud_alert:${eventId}`).digest().subarray(0, 16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const h = bytes.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

function asString(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
}

export class CoreAdminFraudAlertProjectorService {
  private readonly dataSource: DataSource | null;
  private readonly logger: Pick<Logger, 'warn'>;

  constructor(options: CoreAdminFraudAlertProjectorOptions = {}) {
    this.dataSource = options.dataSource ?? null;
    this.logger = options.logger ?? new Logger(CoreAdminFraudAlertProjectorService.name);
  }

  /** Projects one eligible Admin domain event into public.admin_security_fraud_alerts idempotently. */
  async projectEvent(event: Readonly<ClaimedAdminDomainEvent>): Promise<boolean> {
    if (!this.dataSource || !this.dataSource.isInitialized) return false;
    const rule = FRAUD_ALERT_RULES[event.eventType];
    if (!rule) return false;

    const payload = event.payload ?? {};
    const libraryId = asString(payload.libraryId, 64);
    const branchId = asString(payload.branchId, 64);
    if (!libraryId || !UUID_RE.test(libraryId) || !branchId || !UUID_RE.test(branchId)) {
      return false;
    }

    const alertId = deriveProjectedFraudAlertId(event.eventId);
    const targetEntity = asString(payload.targetEntity ?? payload.receiptNumber ?? payload.voucherNo ?? event.aggregateId, 160) ?? event.aggregateId.slice(0, 160);
    const managerName = asString(payload.actorName ?? payload.managerName ?? payload.actorId, 120) ?? 'System Actor';
    const managerRole = asString(payload.actorRole ?? payload.managerRole, 64) ?? 'ADMIN';
    const oldValue = asString(payload.oldValue ?? payload.previousStatus, 255);
    const newValue = asString(payload.newValue ?? payload.status ?? payload.amountMinor, 255);
    const notes = asString(payload.reason ?? payload.detail, 1000);
    const ipAddress = asString(payload.ipAddress, 64);

    try {
      await this.dataSource.manager.query(
        `INSERT INTO public.admin_security_fraud_alerts
           (id, library_id, branch_id, severity, entity_type, action_title, target_entity,
            old_value, new_value, manager_name, manager_role, justification_notes, ip_address)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::public.admin_security_fraud_alerts_severity_enum,
                 $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (id) DO NOTHING`,
        [alertId, libraryId, branchId, rule.severity, rule.entityType, rule.actionTitle, targetEntity, oldValue, newValue, managerName, managerRole, notes, ipAddress],
      );
      return true;
    } catch {
      this.logger.warn({ event: 'ADMIN_OUTBOX.FRAUD_ALERT_PROJECT_FAILED', eventId: event.eventId, eventType: event.eventType });
      return false;
    }
  }
}

// RESPONSIBILITY: Safe CSV parsing, transactional bulk renewal import, and persistent SMS/Email queue helper.
// FLOW: ManagerFinanceRenewalsService -> helper -> PostgreSQL (admin_members, admin_notifications, audit_logs, outbox_events)

import { randomBytes, randomUUID } from 'node:crypto';

import {
  MANAGER_RENEWALS_EVENTS,
  MANAGER_RENEWALS_LIMITS,
  MANAGER_RENEWALS_MODE_ALIASES,
  type ManagerRenewalsPaymentMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { ManagerFinanceRenewalsValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';
import { addUtcDaysToIsoDate } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals.mapper.js';
import { recordRenewalAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

export interface ParsedRenewalCsvRow {
  readonly rowNumber: number;
  readonly smartId: string;
  readonly amountPaidMinor: number | null;
  readonly paymentMode: ManagerRenewalsPaymentMode;
  readonly expiryDate: string | null;
  readonly remark: string;
}

export interface RenewalCsvImportResult {
  readonly processedCount: number;
  readonly renewedCount: number;
  readonly skippedCount: number;
  readonly errors: Array<{ row: number; smartId: string; reason: string }>;
}

export interface RenewalBulkNotifyResult {
  readonly channel: 'SMS' | 'EMAIL';
  readonly queuedCount: number;
  readonly skippedCount: number;
  readonly skipped: Array<{ memberId: string; name: string; reason: string }>;
  readonly deliveryMode: 'queued_outbox' | 'provider_configured_queued';
  readonly notificationIds: string[];
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function parseRenewalsCsvBuffer(buffer: Buffer | undefined): ParsedRenewalCsvRow[] {
  if (!buffer || buffer.length === 0) {
    throw new ManagerFinanceRenewalsValidationException('CSV file is empty or missing');
  }
  if (buffer.length > MANAGER_RENEWALS_LIMITS.IMPORT_MAX_BYTES) {
    throw new ManagerFinanceRenewalsValidationException('CSV file exceeds maximum size of 2 MB');
  }
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new ManagerFinanceRenewalsValidationException('CSV must contain a header row and at least one data row');
  }
  const headers = splitCsvLine(lines[0]).map(normalizeHeader);
  const idx = (names: string[]) => headers.findIndex((h) => names.includes(h));
  const smartIdIdx = idx(['smartid', 'membercode', 'id', 'smartidcode']);
  if (smartIdIdx < 0) {
    throw new ManagerFinanceRenewalsValidationException('CSV must include a "Smart ID" or "memberCode" column');
  }
  const amountMinorIdx = idx(['amountpaidminor', 'amountminor', 'paidminor']);
  const amountRupeeIdx = idx(['amountpaid', 'amount', 'due', 'fee']);
  const modeIdx = idx(['paymentmode', 'mode']);
  const expiryIdx = idx(['expirydate', 'newexpirydate', 'expiry']);
  const remarkIdx = idx(['remark', 'notes', 'note']);

  const dataLines = lines.slice(1, MANAGER_RENEWALS_LIMITS.IMPORT_MAX_ROWS + 1);
  return dataLines.map((line, i) => {
    const cols = splitCsvLine(line);
    const smartId = (cols[smartIdIdx] ?? '').replace(/^[=+\-@\t\r]+/, '').trim();
    const rawMinor = amountMinorIdx >= 0 ? cols[amountMinorIdx] : '';
    const rawRupee = amountRupeeIdx >= 0 ? cols[amountRupeeIdx] : '';
    let amountPaidMinor: number | null = null;
    if (rawMinor && Number.isFinite(Number(rawMinor)) && Number(rawMinor) > 0) {
      amountPaidMinor = Math.min(MANAGER_RENEWALS_LIMITS.MAX_AMOUNT_MINOR, Math.round(Number(rawMinor)));
    } else if (rawRupee && Number.isFinite(Number(rawRupee)) && Number(rawRupee) > 0) {
      amountPaidMinor = Math.min(MANAGER_RENEWALS_LIMITS.MAX_AMOUNT_MINOR, Math.round(Number(rawRupee) * 100));
    }
    const modeKey = (modeIdx >= 0 ? (cols[modeIdx] ?? '') : '').trim().toUpperCase();
    const paymentMode = MANAGER_RENEWALS_MODE_ALIASES[modeKey] ?? 'CASH';
    const rawExpiry = (expiryIdx >= 0 ? (cols[expiryIdx] ?? '') : '').trim();
    const expiryDate = ISO_DATE_RE.test(rawExpiry) ? rawExpiry : null;
    const remark = (remarkIdx >= 0 ? (cols[remarkIdx] ?? '') : '').replace(/^[=+\-@\t\r]+/, '').trim().slice(0, MANAGER_RENEWALS_LIMITS.REMARK_MAX) || 'Bulk CSV renewal import';
    return { rowNumber: i + 2, smartId, amountPaidMinor, paymentMode, expiryDate, remark };
  });
}

export async function importRenewalsCsvTx(
  manager: EntityManager,
  libraryId: string,
  businessDate: string,
  rows: readonly ParsedRenewalCsvRow[],
  actor: ManagerRenewalsActorContext,
): Promise<RenewalCsvImportResult> {
  const errors: Array<{ row: number; smartId: string; reason: string }> = [];
  let renewedCount = 0;

  for (const row of rows) {
    if (!row.smartId) {
      errors.push({ row: row.rowNumber, smartId: '', reason: 'Missing Smart ID' });
      continue;
    }
    const params: unknown[] = [libraryId, row.smartId];
    const branchClause = actor.actorBranchId ? ' AND m.branch_id = $3::uuid' : '';
    if (actor.actorBranchId) params.push(actor.actorBranchId);
    const found = (await manager.query(
      `SELECT m.id, m.branch_id, m.plan_id, m.shift_id, m.expiry_date::text, m.currency,
              COALESCE(m.due_fee_minor, 0)::bigint::text AS prior_due_minor_text,
              COALESCE(p.duration_days, 30)::int AS duration_days,
              COALESCE(p.price_minor, 0)::bigint::text AS price_minor_text
         FROM public.admin_members m
         LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND LOWER(m.member_code) = LOWER($2) AND m.deleted_at IS NULL${branchClause}
        LIMIT 1 FOR UPDATE OF m`,
      params,
    )) as Array<{ id: string; branch_id: string; plan_id: string | null; shift_id: string | null; expiry_date: string | null; currency: string; prior_due_minor_text: string; duration_days: number; price_minor_text: string }>;
    const member = found[0];
    if (!member) {
      errors.push({ row: row.rowNumber, smartId: row.smartId, reason: 'Member not found in branch scope' });
      continue;
    }
    const baseStart = member.expiry_date && member.expiry_date > businessDate ? member.expiry_date : businessDate;
    const newExpiryDate = row.expiryDate ?? addUtcDaysToIsoDate(baseStart, member.duration_days || 30);
    const planPriceBig = BigInt(member.price_minor_text || '0');
    const priorDueBig = BigInt(member.prior_due_minor_text || '0');
    const paidBig = row.amountPaidMinor !== null ? BigInt(row.amountPaidMinor) : planPriceBig;
    const totalDueBig = priorDueBig + planPriceBig > paidBig ? priorDueBig + planPriceBig - paidBig : 0n;
    const feeStatus = totalDueBig > 0n ? 'DUE' : 'PAID';

    await manager.query(
      `UPDATE public.admin_members
          SET status = 'ACTIVE'::public.admin_members_status_enum,
              fee_status = $3::public.admin_members_fee_status_enum,
              expiry_date = $4::date,
              total_paid_minor = COALESCE(total_paid_minor, 0) + $5::bigint,
              due_fee_minor = $6::bigint,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $7::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, feeStatus, newExpiryDate, paidBig.toString(), totalDueBig.toString(), member.id],
    );

    if (paidBig > 0n) {
      const receiptNumber = `RCP-CSV-${businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
      await manager.query(
        `INSERT INTO public.admin_payments (
           id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
           late_fee_minor, currency, mode, received_by, status, remark
         ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8,
           $9::public.admin_payments_mode_enum, $10, 'PAID'::public.admin_payments_status_enum, $11)`,
        [randomUUID(), libraryId, member.branch_id, receiptNumber, member.id, businessDate, paidBig.toString(), member.currency || 'INR', row.paymentMode, actor.actorId?.trim() || 'Manager', row.remark],
      );
      await manager.query(
        `INSERT INTO public.ledger_entries
           (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
           ($1::uuid, $2::uuid, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
           ($7::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $5::bigint, $6)`,
        [randomUUID(), libraryId, randomUUID(), row.paymentMode === 'CASH' ? 'CASH_RECEIPTS' : `${row.paymentMode}_RECEIPTS`, paidBig.toString(), member.currency || 'INR', randomUUID()],
      );
    }
    renewedCount += 1;
  }

  await recordRenewalAuditAndOutbox(manager, {
    actor, libraryId, resourceType: 'admin_members', resourceId: libraryId,
    operation: 'FINANCE_RENEWAL_BULK_IMPORT',
    detail: `Bulk CSV renewal import: ${renewedCount} renewed, ${errors.length} skipped`,
    oldValue: {}, newValue: { processedCount: rows.length, renewedCount, skippedCount: errors.length },
    outboxEvents: [],
  });

  return { processedCount: rows.length, renewedCount, skippedCount: errors.length, errors: errors.slice(0, 50) };
}

export async function dispatchRenewalsBulkNotifyTx(
  manager: EntityManager,
  libraryId: string,
  input: { readonly channel: 'SMS' | 'EMAIL'; readonly memberIds: readonly string[]; readonly subject?: string; readonly message?: string },
  actor: ManagerRenewalsActorContext,
): Promise<RenewalBulkNotifyResult> {
  const uniqueIds = Array.from(new Set(input.memberIds));
  const params: unknown[] = [libraryId, uniqueIds];
  const branchClause = actor.actorBranchId ? ' AND m.branch_id = $3::uuid' : '';
  if (actor.actorBranchId) params.push(actor.actorBranchId);

  const members = (await manager.query(
    `SELECT m.id, m.branch_id, m.name, m.phone, m.email, m.expiry_date::text
       FROM public.admin_members m
      WHERE m.library_id = $1::uuid AND m.id = ANY($2::uuid[]) AND m.deleted_at IS NULL${branchClause}`,
    params,
  )) as Array<{ id: string; branch_id: string; name: string; phone: string | null; email: string | null; expiry_date: string | null }>;

  const providerReady = input.channel === 'EMAIL' ? Boolean(process.env.SMTP_HOST?.trim()) : Boolean(process.env.SMS_GATEWAY_URL?.trim());
  const deliveryMode: RenewalBulkNotifyResult['deliveryMode'] = providerReady ? 'provider_configured_queued' : 'queued_outbox';
  const skipped: Array<{ memberId: string; name: string; reason: string }> = [];
  const notificationIds: string[] = [];

  for (const m of members) {
    const cleanPhone = (m.phone ?? '').replace(/\D/g, '');
    const cleanEmail = (m.email ?? '').trim().toLowerCase();
    if (input.channel === 'SMS' && cleanPhone.length < 10) {
      skipped.push({ memberId: m.id, name: m.name, reason: 'Missing valid phone number' });
      continue;
    }
    if (input.channel === 'EMAIL' && (!cleanEmail.includes('@') || cleanEmail.endsWith('@member.local'))) {
      skipped.push({ memberId: m.id, name: m.name, reason: 'Missing real email address' });
      continue;
    }
    const notifId = randomUUID();
    const title = (input.subject?.trim() || `${input.channel} Renewal Alert: ${m.name}`).slice(0, MANAGER_RENEWALS_LIMITS.NOTIF_TITLE_MAX);
    const body = input.message?.trim() || `Membership renewal notice queued via ${input.channel} (expiry: ${m.expiry_date ?? 'N/A'})`;
    await manager.query(
      `INSERT INTO public.admin_notifications (id, library_id, branch_id, title, message, category, priority, is_read)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, 'HIGH'::public.admin_notifications_priority_enum, false)`,
      [notifId, libraryId, m.branch_id, title, body.slice(0, 1000), `RENEWAL_${input.channel}`],
    );
    await manager.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [randomUUID(), randomUUID(), MANAGER_RENEWALS_EVENTS.NOTIFICATION_CREATED, notifId, JSON.stringify({ libraryId, branchId: m.branch_id, memberId: m.id, channel: input.channel, category: `RENEWAL_${input.channel}` })],
    );
    notificationIds.push(notifId);
  }

  await recordRenewalAuditAndOutbox(manager, {
    actor, libraryId, resourceType: 'admin_notifications', resourceId: notificationIds[0] ?? libraryId,
    operation: 'FINANCE_RENEWAL_BULK_NOTIFY',
    detail: `Bulk ${input.channel} renewal dispatch queued: ${notificationIds.length} queued, ${skipped.length} skipped`,
    oldValue: {}, newValue: { channel: input.channel, queuedCount: notificationIds.length, skippedCount: skipped.length, deliveryMode },
    outboxEvents: [],
  });

  return { channel: input.channel, queuedCount: notificationIds.length, skippedCount: skipped.length, skipped, deliveryMode, notificationIds };
}

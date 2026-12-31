// RESPONSIBILITY: Idempotent outbox-to-admin_notifications projector converting published Admin domain events into persistent bell alerts without feedback loops.
// FLOW: CoreAdminDomainEventConsumerService -> projectEvent -> public.admin_notifications (ON CONFLICT (id) DO NOTHING)

import { createHash } from 'node:crypto';

import { Logger } from '@nestjs/common';

import type { DataSource } from 'typeorm';
import type { ClaimedAdminDomainEvent } from '@/core/event-infrastructure/repositories/core-admin-domain-dispatch.repository.js';
import { mapExtendedAdminDomainEventTemplate } from '@/core/event-infrastructure/services/core-admin-domain-notification-templates.helper.js';

export type AdminNotificationProjectorPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface ProjectedAdminNotification {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly title: string;
  readonly message: string;
  readonly category: string;
  readonly priority: AdminNotificationProjectorPriority;
  readonly icon: string;
  readonly actionLink: string;
  readonly targetRoles: readonly string[];
}

export interface CoreAdminDomainNotificationProjectorOptions {
  readonly dataSource?: DataSource;
  readonly logger?: Pick<Logger, 'log' | 'warn'>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const INSERT_NOTIFICATION_SQL = `INSERT INTO public.admin_notifications (
  id, library_id, branch_id, title, message, category, priority, icon, action_link, is_read, target_roles
) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7::public.admin_notifications_priority_enum, $8, $9, false, $10::jsonb)
ON CONFLICT (id) DO NOTHING`;

function readString(obj: Readonly<Record<string, unknown>>, keys: readonly string[]): string {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim().length > 0) return val.trim();
  }
  return '';
}

function readUuid(payload: Readonly<Record<string, unknown>>, keys: readonly string[]): string | null {
  const direct = readString(payload, keys).toLowerCase();
  if (direct && UUID_RE.test(direct)) return direct;
  const scope = payload.tenantScope;
  if (scope && typeof scope === 'object' && !Array.isArray(scope)) {
    const nested = readString(scope as Record<string, unknown>, keys).toLowerCase();
    if (nested && UUID_RE.test(nested)) return nested;
  }
  return null;
}

/** Derives a stable RFC-4122-shaped UUID per outbox eventId for migration-free idempotency. */
export function deriveProjectedNotificationId(eventId: string): string {
  const hex = createHash('sha256').update(`admin-domain-notification:${eventId.trim().toLowerCase()}`).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function mapEventTemplate(
  eventType: string,
  payload: Readonly<Record<string, unknown>>,
): Omit<ProjectedAdminNotification, 'id' | 'libraryId' | 'branchId'> | null {
  // Never project notification-center events back into admin_notifications (prevents self-loop).
  if (eventType.startsWith('COMMUNICATION.NOTIFICATION.')) return null;

  const subject = readString(payload, ['title', 'reason', 'description', 'ticketNumber', 'memberName', 'staffName']);
  const suffix = subject ? `: ${subject.slice(0, 100)}` : '';

  if (eventType === 'ACCOUNTING.EXPENSE.CREATED') {
    return {
      title: 'Expense Recorded',
      message: `A branch expense entry was submitted${suffix}.`,
      category: 'FINANCE',
      priority: payload.requiresApproval === true ? 'HIGH' : 'MEDIUM',
      icon: '💸',
      actionLink: '/admin/admin_accounting/accounts_expenses',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType === 'ACCOUNTING.EXPENSE.APPROVED' || eventType === 'ACCOUNTING.EXPENSE.REJECTED' || eventType === 'ACCOUNTING.EXPENSE.DELETED') {
    const verb = eventType.endsWith('.APPROVED') ? 'approved' : eventType.endsWith('.DELETED') ? 'deleted' : 'rejected';
    return {
      title: `Expense ${verb === 'approved' ? 'Approved' : verb === 'deleted' ? 'Deleted' : 'Rejected'}`,
      message: `An expense record has been ${verb}${suffix}.`,
      category: 'FINANCE',
      priority: verb === 'approved' ? 'LOW' : 'HIGH',
      icon: verb === 'approved' ? '✅' : verb === 'deleted' ? '🗑️' : '⚠️',
      actionLink: '/admin/admin_accounting/accounts_expenses',
      targetRoles: verb === 'deleted' ? ['ADMIN'] : ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType.startsWith('ACCOUNTING.DAILY_SETTLEMENT.')) {
    const flagged = eventType.endsWith('.DISCREPANCY_FLAGGED');
    const approved = eventType.endsWith('.APPROVED');
    return {
      title: flagged ? 'Settlement Discrepancy Flagged' : approved ? 'Daily Settlement Approved' : 'Daily Settlement Submitted',
      message: flagged
        ? `Cash handover discrepancy requires review${suffix}.`
        : approved
          ? `A daily settlement record was verified and cleared${suffix}.`
          : `A branch daily settlement was submitted for approval${suffix}.`,
      category: 'FINANCE',
      priority: flagged ? 'URGENT' : approved ? 'LOW' : 'HIGH',
      icon: flagged ? '🚨' : approved ? '✅' : '🧾',
      actionLink: '/admin/admin_accounting/accounts_daily_settlement',
      targetRoles: flagged ? ['ADMIN', 'MANAGER'] : approved ? ['ADMIN'] : ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType.startsWith('MEMBER.BLACKLIST.') || eventType.startsWith('ADMIN.MEMBERS_BLACKLIST.')) {
    const expired = eventType.includes('EXPIRED');
    const revoked = eventType.includes('REVOKED') || eventType.includes('PARDON') || eventType.includes('REMOVED');
    if (expired) {
      return {
        title: 'Member Ban Expired',
        message: `A member blacklist period has expired${suffix}.`,
        category: 'SECURITY',
        priority: 'LOW',
        icon: '⌛',
        actionLink: '/admin/admin_members/members_blacklist',
        targetRoles: ['ADMIN', 'MANAGER'],
      };
    }
    return {
      title: revoked ? 'Member Ban Lifted' : 'Member Blacklisted',
      message: revoked
        ? `A member blacklist restriction was lifted${suffix}.`
        : `A member was added to the blacklist${suffix}.`,
      category: 'SECURITY',
      priority: revoked ? 'LOW' : 'HIGH',
      icon: revoked ? '🔓' : '⛔',
      actionLink: '/admin/admin_members/members_blacklist',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType.startsWith('ADMIN.STAFF_PAYROLL.')) {
    return {
      title: 'Staff Payroll Updated',
      message: `A staff payroll action completed (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'STAFF',
      priority: 'MEDIUM',
      icon: '💼',
      actionLink: '/admin/admin_staff/staff_payroll',
      targetRoles: ['ADMIN'],
    };
  }
  if (eventType.startsWith('FINANCE.SECURITY_DEPOSIT.')) {
    return {
      title: 'Security Deposit Updated',
      message: `A member security deposit record changed (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'FINANCE',
      priority: 'MEDIUM',
      icon: '🏦',
      actionLink: '/admin/admin_finance/finance_security_deposits',
      targetRoles: ['ADMIN'],
    };
  }
  if (eventType.startsWith('COMMUNICATION.COMPLAINT.') || eventType.startsWith('ADMIN.COMMUNICATION_COMPLAINT.')) {
    return {
      title: 'Complaint Activity',
      message: `A member complaint record was updated${suffix}.`,
      category: 'SUPPORT',
      priority: eventType.includes('ESCALATED') ? 'URGENT' : 'HIGH',
      icon: '📢',
      actionLink: '/admin/admin_communication/communication_complaints',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType === 'COMMUNICATION.NOTICE.BROADCASTED' || eventType === 'COMMUNICATION.NOTICE.CREATED' || eventType === 'ADMIN.COMMUNICATION_NOTICE.CREATED') {
    return {
      title: 'Notice Published',
      message: `A library notice was published${suffix}.`,
      category: 'NOTICE',
      priority: payload.priority === 'EMERGENCY' ? 'URGENT' : 'MEDIUM',
      icon: payload.priority === 'EMERGENCY' ? '🚨' : '📌',
      actionLink: '/admin/admin_communication/communication_notices',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType.startsWith('ADMIN.SETTINGS_SUPPORT.')) {
    return {
      title: 'Support Ticket Update',
      message: `A support ticket was updated (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'SUPPORT',
      priority: 'MEDIUM',
      icon: '🎫',
      actionLink: '/admin/admin_settings/settings_support',
      targetRoles: ['ADMIN'],
    };
  }
  return mapExtendedAdminDomainEventTemplate(eventType, payload, suffix);
}

/** Projects a claimed Admin domain event into a normalized notification row or null if unmapped/unscoped. */
export function buildProjectedAdminNotification(event: Readonly<ClaimedAdminDomainEvent>): ProjectedAdminNotification | null {
  const payload = event.payload && typeof event.payload === 'object' ? event.payload : {};
  const libraryId = readUuid(payload, ['libraryId', 'library_id', 'tenantId']);
  if (!libraryId) return null;
  const template = mapEventTemplate(event.eventType, payload);
  if (!template) return null;
  const branchId = readUuid(payload, ['branchId', 'branch_id']);
  return {
    id: deriveProjectedNotificationId(event.eventId),
    libraryId,
    branchId,
    title: template.title.slice(0, 160),
    message: template.message.slice(0, 1000),
    category: template.category.slice(0, 64),
    priority: template.priority,
    icon: template.icon.slice(0, 16),
    actionLink: template.actionLink.slice(0, 255),
    targetRoles: template.targetRoles,
  };
}

export class CoreAdminDomainNotificationProjectorService {
  private readonly dataSource?: DataSource;
  private readonly logger: Pick<Logger, 'log' | 'warn'>;

  constructor(options: CoreAdminDomainNotificationProjectorOptions = {}) {
    this.dataSource = options.dataSource;
    this.logger = options.logger ?? new Logger(CoreAdminDomainNotificationProjectorService.name);
  }

  /** Inserts a projected notification idempotently into public.admin_notifications. */
  async projectEvent(event: Readonly<ClaimedAdminDomainEvent>): Promise<{ projected: boolean; notificationId: string | null }> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      return { projected: false, notificationId: null };
    }
    const row = buildProjectedAdminNotification(event);
    if (!row) return { projected: false, notificationId: null };
    await this.dataSource.query(INSERT_NOTIFICATION_SQL, [
      row.id,
      row.libraryId,
      row.branchId,
      row.title,
      row.message,
      row.category,
      row.priority,
      row.icon,
      row.actionLink,
      JSON.stringify(row.targetRoles),
    ]);
    return { projected: true, notificationId: row.id };
  }
}

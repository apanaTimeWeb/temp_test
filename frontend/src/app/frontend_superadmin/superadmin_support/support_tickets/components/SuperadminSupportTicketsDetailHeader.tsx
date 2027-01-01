'use client';

import React from 'react';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import { useSuperadminSupportTicketAgents } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketLookups';
import { formatAccessLeaseRemaining } from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewMappers';
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Key,
  Lock,
  RotateCcw,
  ShieldCheck,
  Timer,
  User,
  X,
  Zap,
} from 'lucide-react';
import type {
  SuperadminSupportTicket,
  SuperadminSupportTicketPriority,
  SuperadminSupportTicketStatus,
  SuperadminSupportTimeLimitedAccess,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';
import { SuperadminSupportTicketsCategoryIcon } from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsCategoryIcon';

interface SuperadminSupportTicketsDetailHeaderProps {
  tkt: SuperadminSupportTicket;
  status: SuperadminSupportTicketStatus;
  setStatus: (status: SuperadminSupportTicketStatus) => void;
  priority: SuperadminSupportTicketPriority;
  setPriority: (prio: SuperadminSupportTicketPriority) => void;
  assignee: string;
  setAssignee: (assignee: string) => void;
  timeLimitedAccess: SuperadminSupportTimeLimitedAccess;
  onOpenEscalate: () => void;
  onOpenResolve: () => void;
  onOpenReopen: () => void;
  onOpenGrantAccess: () => void;
  onRevokeAccess: () => void;
  onClose: () => void;
  onSavePreview: () => void;
  t: (key: string, values?: Record<string, string | number>) => string;
}

export default function SuperadminSupportTicketsDetailHeader({
  tkt,
  status,
  setStatus,
  priority,
  setPriority,
  assignee,
  setAssignee,
  timeLimitedAccess,
  onOpenEscalate,
  onOpenResolve,
  onOpenReopen,
  onOpenGrantAccess,
  onRevokeAccess,
  onClose,
  onSavePreview,
  t,
}: SuperadminSupportTicketsDetailHeaderProps) {
  const { assigneeOptions } = useSuperadminSupportTicketAgents(assignee);
  const leaseStatus = timeLimitedAccess.hasActiveAccess ? formatAccessLeaseRemaining(timeLimitedAccess.expiresAt) : null;
  const isLeaseLive = Boolean(timeLimitedAccess.hasActiveAccess && leaseStatus && !leaseStatus.expired);

  return (
    <>
      {/* Header - Compact & Sleek Top Bar (Fixed) */}
      <div className="p-3.5 sm:p-4 border-b border-border bg-card shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-bold text-primary-text bg-primary-subtle px-2 py-0.5 rounded-lg border border-primary shadow-xs">
              {tkt.id}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider border shadow-xs ${
                status === 'Resolved'
                  ? 'text-success-text bg-success-bg border-success'
                  : status === 'Escalated'
                  ? 'text-danger-text bg-danger-bg border-danger motion-safe:animate-pulse'
                  : status === 'Reopened'
                  ? 'text-info-text bg-info-bg border-info'
                  : status === 'Open'
                  ? 'text-danger-text bg-danger-bg border-danger'
                  : 'text-warning-text bg-warning-bg border-warning'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${status === 'Resolved' ? 'bg-success-text' : status === 'Escalated' ? 'bg-danger-text' : status === 'Open' ? 'bg-danger-text' : 'bg-warning-text motion-safe:animate-pulse'}`} />
              {status}
            </span>

            <select id="sup-support-tickets-detail-header-priority" name="sup-support-tickets-detail-header-priority"
              aria-label={t('COPY.PRIORITY')}
              value={priority}
              onChange={(e) => setPriority(e.target.value as SuperadminSupportTicketPriority)}
              className={`text-xs font-bold px-2 py-0.5 rounded-full border shadow-xs bg-input cursor-pointer outline-none ${
                priority === 'Urgent' || priority === 'High'
                  ? 'text-danger-text border-danger'
                  : priority === 'Medium'
                  ? 'text-warning-text border-warning'
                  : 'text-text-secondary border-border'
              }`}
            >
              <option value="Urgent">Urgent Priority</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-primary-subtle border border-primary text-primary-text font-medium text-xs">
              <SuperadminSupportTicketsCategoryIcon category={tkt.category} />
              <span>{tkt.category}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border shadow-xs ${
                tkt.slaBreach ? 'text-danger-text bg-danger-bg border-danger motion-safe:animate-pulse' : 'text-success-text bg-success-bg border-success'
              }`}
            >
              <Timer size={12} className={tkt.slaBreach ? 'text-danger-text' : 'text-success-text'} />
              <span>{tkt.slaBreach ? 'SLA Breached' : `SLA: ${tkt.slaTargetHours || 4}h (${tkt.slaRemaining || 'On Track'})`}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {status !== 'Resolved' && status !== 'Closed' && (
              <button type="button" onClick={onOpenEscalate} className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-danger bg-danger-bg hover:bg-surface-hover text-danger-text text-xs font-bold motion-safe:transition-all shadow-xs cursor-pointer motion-safe:active:scale-[0.97]" title={t('COPY.ESCALATE_TICKET')}>
                <Zap size={12} className="text-danger-text" /><span className="hidden sm:inline">{t('COPY.ESCALATE_TICKET')}</span>
              </button>
            )}
            {status === 'Resolved' || status === 'Closed' ? (
              <button type="button" onClick={onOpenReopen} className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-info bg-info-bg hover:bg-surface-hover text-info-text text-xs font-bold motion-safe:transition-all shadow-xs cursor-pointer motion-safe:active:scale-[0.97]" title={t('COPY.REOPEN_TICKET')}>
                <RotateCcw size={12} className="text-info-text" /><span>{t('COPY.REOPEN_TICKET')}</span>
              </button>
            ) : (
              <button type="button" onClick={onOpenResolve} className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-success bg-success-bg hover:bg-surface-hover text-success-text text-xs font-bold motion-safe:transition-all shadow-xs cursor-pointer motion-safe:active:scale-[0.97]" title={t('COPY.RESOLVE_TICKET')}>
                <CheckCircle2 size={12} className="text-success-text" /><span>{t('COPY.RESOLVE_TICKET')}</span>
              </button>
            )}
            <button type="button" aria-label={t('COPY.CLOSE_TICKET_DETAILS')} className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer" onClick={onClose} data-testid="superadmin-support-tickets-support-tickets-detail-close-ticket-details-1">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Title & Tenant Metadata Row */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pt-0.5">
          <h2 id="superadmin-support-ticket-detail-title" className="text-base sm:text-lg font-bold text-text-primary tracking-tight leading-snug truncate" title={tkt.subject}>
            {tkt.subject}
          </h2>
          <div className="flex items-center gap-3 text-xs text-text-secondary shrink-0">
            <span className="flex items-center gap-1 font-medium text-text-primary">
              <Building2 size={12} className="text-primary-text" />
              <strong>{tkt.tenant}</strong>
              {tkt.contact && <span className="text-text-secondary">({tkt.contact})</span>}
            </span>
            <span className="text-text-secondary">•</span>
            <span className="flex items-center gap-1 text-text-secondary">
              <Clock size={12} className="text-primary-text" />
              <span>{t('COPY.OPENED')} {tkt.age} {t('COPY.AGO')}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Quick Controls & Privacy Shield Toolbar */}
      <div className="px-3.5 sm:px-4 py-2 bg-surface border-b border-border shrink-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 items-center">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-text-secondary font-bold shrink-0 flex items-center gap-1">
              <User size={12} className="text-primary-text" />
              <span>{t('COPY.ASSIGNEE')}:</span>
            </span>
            <div className="flex-1 min-w-0">
              <SearchableCombobox
                aria-label="Ticket Assignee"
                options={assigneeOptions}
                value={assignee}
                onChange={setAssignee}
                placeholder="Select assignee..."
                searchPlaceholder="Search support agent..."
                clearable={false}
                countLabel="agents"
                data-testid="superadmin-support-tickets-detail-assignee"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-text-secondary font-bold shrink-0 flex items-center gap-1">
              <Clock size={12} className="text-success-text" />
              <span>{t('COPY.UPDATE_STATUS')}:</span>
            </span>
            <select id="sup-support-tickets-detail-header-status" name="sup-support-tickets-detail-header-status"
              aria-label="Ticket Status"
              className="flex-1 rounded-xl border border-border bg-input px-2.5 py-1 text-xs font-semibold text-text-primary outline-none hover:border-border-focus focus:border-border-focus motion-safe:transition-colors cursor-pointer shadow-xs"
              value={status}
              onChange={(e) => setStatus(e.target.value as SuperadminSupportTicketStatus)}
              data-testid="superadmin-support-tickets-detail-status"
            >
              <option value="Open">{t('COPY.OPEN')}</option>
              <option value="In-Progress">{t('COPY.IN_PROGRESS')}</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">{t('COPY.RESOLVED')}</option>
              <option value="Closed">Closed</option>
              <option value="Reopened">Reopened</option>
            </select>
          </div>

          <div className="flex items-center justify-between sm:justify-start lg:justify-end gap-2">
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${
                  isLeaseLive
                    ? 'bg-warning-bg border-warning text-warning-text'
                    : timeLimitedAccess.hasActiveAccess
                    ? 'bg-surface border-border text-text-secondary'
                    : 'bg-primary-subtle border-primary text-primary-text'
                }`}
                title={
                  timeLimitedAccess.hasActiveAccess
                    ? (timeLimitedAccess.persistedInDb ? `Persisted DB lease (${leaseStatus?.label ?? 'Expired'})` : `Audit record only (${leaseStatus?.label ?? 'Expired'})`)
                    : 'Zero-Trust Shield Enforced'
                }
              >
                <ShieldCheck size={11} className={isLeaseLive ? 'text-warning-text' : 'text-primary-text'} />
                <span>
                  {timeLimitedAccess.hasActiveAccess
                    ? (isLeaseLive
                      ? `${timeLimitedAccess.persistedInDb ? 'DB Lease' : 'Audit Lease'}: ${leaseStatus?.label}`
                      : 'Lease Expired')
                    : 'Privacy Shield'}
                </span>
              </span>
              {timeLimitedAccess.hasActiveAccess ? (
                <button type="button" onClick={onRevokeAccess} aria-label={t('COPY.REVOKE_ACCESS')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-danger bg-danger-bg hover:bg-surface-hover text-danger-text text-xs font-bold cursor-pointer" title={t('COPY.REVOKE_ACCESS')}>
                  <Lock size={14} />
                </button>
              ) : (
                <button type="button" onClick={onOpenGrantAccess} aria-label={t('COPY.TIME_LIMITED_ACCESS')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-primary bg-primary-subtle hover:bg-surface-hover text-primary-text text-xs font-bold cursor-pointer" title={t('COPY.TIME_LIMITED_ACCESS')}>
                  <Key size={14} className="text-primary-text" />
                </button>
              )}
            </div>
            <button type="button" className="min-h-11 inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-3.5 py-2 text-xs font-bold text-on-primary shadow-sm motion-safe:transition-all cursor-pointer motion-safe:active:scale-[0.97] shrink-0" onClick={onSavePreview} data-testid="superadmin-support-tickets-detail-save-changes">
              <Check size={13} /><span>{t('COPY.APPLY_LOCAL_PREVIEW_CHANGES')}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

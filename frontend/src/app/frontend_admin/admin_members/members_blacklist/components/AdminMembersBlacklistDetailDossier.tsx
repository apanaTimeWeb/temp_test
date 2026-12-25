'use client';

import type { AdminBlacklistRecord } from '@/app/frontend_admin/admin_members/members_blacklist/types/AdminMembersBlacklistTypes';
import {
  formatAdminBlacklistDate,
  openBlacklistWhatsAppNotice,
} from '@/app/frontend_admin/admin_members/members_blacklist/utils/adminMembersBlacklistCsvExcel';
import { printDisciplinaryMemoHtml } from '@/app/frontend_admin/admin_members/members_blacklist/utils/adminMembersBlacklistPrintHtml';
import { AlertTriangle, Lock, MessageSquare, Printer, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

interface AdminMembersBlacklistDetailDossierProps {
  record: AdminBlacklistRecord;
  locale: string;
  onPardon: (record: AdminBlacklistRecord) => void;
  onClose: () => void;
}

export function AdminMembersBlacklistDetailDossier({
  record,
  locale,
  onPardon,
  onClose,
}: AdminMembersBlacklistDetailDossierProps) {
  const t = useTranslations('ADMIN_BLACKLIST');
  const tl = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isNetwork = record.banScope === 'NETWORK_WIDE' || !record.banScope;
  const isPardoned = record.status === 'Pardoned';
  const hasValidPhone = (record.phone || '').replace(/\D/g, '').length >= 10;

  useEffect(() => {
    sectionRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    headingRef.current?.focus({ preventScroll: true });
  }, [record.id]);

  const handlePrintMemo = () => {
    printDisciplinaryMemoHtml(record, {
      THEFT_STOLEN_PROPERTY: tl('CAT_OPT_THEFT', 'Theft / Stolen Property'),
      INDISCIPLINE_MISCONDUCT: tl('CAT_OPT_INDISCIPLINE', 'Gross Indiscipline & Misconduct'),
      PHYSICAL_ALTERCATION: tl('CAT_OPT_ALTERCATION', 'Physical Altercation / Threat'),
      PROPERTY_VANDALISM: tl('CAT_OPT_VANDALISM', 'Property Damage & Vandalism'),
      UNAUTHORIZED_OCCUPANCY: tl('CAT_OPT_OCCUPANCY', 'Unauthorized Occupancy / Proxy Seating'),
      FEE_DEFAULT_FRAUD: tl('CAT_OPT_FRAUD', 'Severe Fee Fraud / Fake Receipt'),
      OTHER: tl('CAT_OPT_OTHER', 'Other Disciplinary Violation'),
    });
  };

  const handleWhatsApp = () => {
    const scopeText = isNetwork
      ? tl('WA_SCOPE_ALL', 'All Branches (Network-Wide)')
      : record.branch || tl('WA_SCOPE_BRANCH', 'Branch');
    openBlacklistWhatsAppNotice(record, {
      title: tl('WA_NOTICE_TITLE', 'OFFICIAL EXPULSION & BLACKLIST NOTICE'),
      body: tl('WA_NOTICE_BODY', `Dear ${record.name},\nYou are hereby notified that due to disciplinary policy violations you have been blacklisted and expelled with immediate effect.\n\n• Reason: ${record.reason}\n• Ban Scope: ${scopeText}\n• Seat Allocation: Vacated immediately\n• Biometric Access: Blocked\n\nUnauthorized entry will be treated as a policy violation. Contact the central administration office for any formal appeal.\n- Chief Security Administrator`, {
        name: record.name,
        reason: record.reason,
        scope: scopeText,
      }),
      scopeAll: tl('WA_SCOPE_ALL', 'All Branches (Network-Wide)'),
      scopeBranchFallback: tl('WA_SCOPE_BRANCH', 'Branch'),
      missingPhone: tl('WA_MISSING_PHONE', 'Valid phone number is required to send a WhatsApp notice.'),
    });
  };

  return (
    <section
      ref={sectionRef}
      className="rounded-2xl border border-danger bg-card p-5 md:p-6 shadow-card space-y-4"
      aria-labelledby="admin-blacklist-record-detail-title"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 ref={headingRef} tabIndex={-1} id="admin-blacklist-record-detail-title" className="text-lg font-bold text-text-primary tracking-tight focus:outline-none">
              {record.name}
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                isPardoned ? 'bg-success-bg text-success-text border-success' : 'bg-danger-bg text-danger-text border-danger'
              }`}
            >
              {isPardoned ? <ShieldCheck size={12} aria-hidden="true" /> : <ShieldAlert size={12} aria-hidden="true" />}
              {isPardoned ? tl('STATUS_PARDONED', 'Pardoned') : record.status === 'Expired' ? tl('STATUS_EXPIRED', 'Expired') : t('STATUS_BLACKLISTED')}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                isNetwork ? 'bg-danger-bg text-danger-text border-danger' : 'bg-warning-bg text-warning-text border-warning'
              }`}
            >
              {isNetwork ? tl('DOSSIER_NETWORK_BAR', 'Network-Wide Bar') : record.branch || tl('DOSSIER_BRANCH_ONLY', 'Branch Only')}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-highlight px-2.5 py-0.5 text-xs font-medium text-text-secondary border border-border">
              {tl(
                ({
                  THEFT_STOLEN_PROPERTY: 'CAT_OPT_THEFT',
                  INDISCIPLINE_MISCONDUCT: 'CAT_OPT_INDISCIPLINE',
                  PHYSICAL_ALTERCATION: 'CAT_OPT_ALTERCATION',
                  PROPERTY_VANDALISM: 'CAT_OPT_VANDALISM',
                  UNAUTHORIZED_OCCUPANCY: 'CAT_OPT_OCCUPANCY',
                  FEE_DEFAULT_FRAUD: 'CAT_OPT_FRAUD',
                  OTHER: 'CAT_OPT_OTHER',
                } as Record<string, string>)[record.category || 'INDISCIPLINE_MISCONDUCT'] ?? 'CAT_OPT_OTHER',
                record.category || 'INDISCIPLINE_MISCONDUCT',
              )}
            </span>
          </div>
          <p className="text-xs text-text-secondary font-mono">
            {tl('DOSSIER_PHONE', 'Phone')}: {record.phone || '—'} · {tl('DOSSIER_REF', 'Record Ref')}: {record.id} · {tl('DOSSIER_LOGGED', 'Logged')}: {formatAdminBlacklistDate(record.blacklistedOn, locale)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrintMemo}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-info bg-info-bg px-3 py-2 text-xs font-semibold text-info-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-opacity shadow-card"
            title={tl('PRINT_MEMO_TITLE', 'Print Formal Disciplinary Memo')}
          >
            <Printer size={14} aria-hidden="true" />
            <span>{tl('PRINT_EXPULSION_NOTICE', 'Print Expulsion Notice')}</span>
          </button>

          <button
            type="button"
            disabled={!hasValidPhone}
            onClick={handleWhatsApp}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-2 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-opacity shadow-card disabled:opacity-40 disabled:cursor-not-allowed"
            title={hasValidPhone ? tl('WA_SEND_TITLE', 'Send Notice via WhatsApp') : tl('WA_MISSING_PHONE', 'Valid phone number is required to send a WhatsApp notice.')}
          >
            <MessageSquare size={14} aria-hidden="true" />
            <span>{tl('WHATSAPP_ALERT', 'WhatsApp Alert')}</span>
          </button>

          {!isPardoned && record.status !== 'Expired' && (
            <button
              type="button"
              onClick={() => onPardon(record)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-warning bg-warning-bg px-3 py-2 text-xs font-semibold text-warning-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-opacity shadow-card disabled:opacity-40"
              title={tl('PARDON_BTN_TITLE', 'Pardon student and revoke ban')}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>{tl('PARDON_LIFT_BAN', 'Pardon / Lift Ban')}</span>
            </button>
          )}

          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors"
            onClick={onClose}
          >
            {t('DETAILS_CLOSE')}
          </button>
        </div>
      </div>

      <div
        className={`rounded-xl border p-3.5 text-xs flex items-start gap-3 ${
          isNetwork ? 'border-danger bg-danger-bg text-danger-text' : 'border-warning bg-warning-bg text-warning-text'
        }`}
      >
        <AlertTriangle size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="block font-bold">
            {isNetwork ? tl('BAN_ALERT_NETWORK_TITLE', 'Network-Wide Bar Enforced') : tl('BAN_ALERT_BRANCH_TITLE', 'Branch Bar Enforced')}
          </strong>
          <span>
            {isNetwork
              ? tl('BAN_ALERT_NETWORK_DESC', 'Student is strictly prohibited from admission, seat reservation, or turnstile entry across ALL library network branches.')
              : tl('BAN_ALERT_BRANCH_DESC', `Student is prohibited from entering ${record.branch || 'this branch'}.`, { branch: record.branch || tl('WA_SCOPE_BRANCH', 'Branch') })}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-surface-highlight p-3">
          <span className="text-xs uppercase font-bold text-text-secondary block tracking-wider">{tl('DOSSIER_OFFICER', 'Sanctioning Officer')}</span>
          <span className="text-xs font-semibold text-text-primary mt-1 block">{record.blacklistedBy || '—'}</span>
        </div>
        <div className="rounded-xl border border-border bg-surface-highlight p-3">
          <span className="text-xs uppercase font-bold text-text-secondary block tracking-wider">{tl('DOSSIER_VACATED_SEAT', 'Vacated Seat')}</span>
          <span className="text-xs font-semibold text-text-primary mt-1 block">{record.previousSeat || '—'}</span>
        </div>
        <div className="rounded-xl border border-border bg-surface-highlight p-3">
          <span className="text-xs uppercase font-bold text-text-secondary block tracking-wider">{tl('DOSSIER_TURNSTILE', 'Turnstile & QR Entry')}</span>
          <span className={`text-xs font-semibold mt-1 flex items-center gap-1 ${isPardoned ? 'text-success-text' : record.status === 'Expired' ? 'text-text-secondary' : 'text-danger-text'}`}>
            {isPardoned ? <ShieldCheck size={12} aria-hidden="true" /> : <Lock size={12} aria-hidden="true" />}{' '}
            {isPardoned
              ? tl('ACCESS_REINSTATED', 'Access Reinstated')
              : record.status === 'Expired'
                ? tl('BAN_EXPIRED_LABEL', 'Ban Expired')
                : record.banValidUntil
                  ? tl('TEMP_BLOCKED_UNTIL', `Temporarily Blocked (until ${formatAdminBlacklistDate(record.banValidUntil, locale)})`, { date: formatAdminBlacklistDate(record.banValidUntil, locale) })
                  : tl('PERMANENTLY_BLOCKED', 'Permanently Blocked')}
          </span>
        </div>
        <div className="rounded-xl border border-border bg-surface-highlight p-3">
          <span className="text-xs uppercase font-bold text-text-secondary block tracking-wider">{tl('BAN_DURATION_LABEL', 'Ban Duration')}</span>
          <span className="text-xs font-semibold text-warning-text mt-1 block">
            {record.banDuration || '—'}{record.banValidUntil ? ` · ${tl('UNTIL_PREFIX', 'Until')} ${formatAdminBlacklistDate(record.banValidUntil, locale)}` : ''}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2">
        <span className="text-xs uppercase font-bold text-text-secondary tracking-wider block">{tl('DOSSIER_DESCRIPTION_HEADING', 'Incident Description & Findings')}</span>
        <p className="text-xs text-text-primary leading-relaxed font-sans">{record.reason}</p>
        {record.firRefNo && (
          <div className="pt-2 text-xs text-danger-text font-mono">
            <strong>{tl('DOSSIER_FIR', 'Police / FIR Reference')}:</strong> {record.firRefNo}
          </div>
        )}
        {record.pardonReason && (
          <div className="mt-3 rounded-lg border border-success bg-success-bg p-3 text-xs text-success-text">
            <strong>{tl('DOSSIER_PARDON_RECORD', 'Reinstatement / Pardon Record')}:</strong> {record.pardonReason}
            <span className="block mt-1 text-xs opacity-80">
              {tl('DOSSIER_APPROVED_BY', `Approved by ${record.pardonedBy || '—'} on ${record.pardonDate ? formatAdminBlacklistDate(record.pardonDate, locale) : '—'}`, {
                by: record.pardonedBy || '—',
                date: record.pardonDate ? formatAdminBlacklistDate(record.pardonDate, locale) : '—',
              })}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

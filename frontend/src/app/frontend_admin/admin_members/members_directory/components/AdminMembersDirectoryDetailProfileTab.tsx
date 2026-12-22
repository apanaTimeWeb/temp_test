'use client';

import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import type { DocPreview } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryDetailData';
import { formatAdminMembersDirectoryCurrency } from '@/app/frontend_admin/admin_members/members_directory/utils/formatAdminMembersDirectoryCurrency';
import { displayValue } from '@/lib/display_value';
import { Armchair, Building2, Clock, CreditCard, ExternalLink, FileText, IndianRupee, Lock, PauseCircle, ShieldCheck, UserRound } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface AdminMembersDirectoryDetailProfileTabProps {
  member: AdminMembersMember;
  status: string;
  expiryDate: string;
  onSelectTab?: (tab: string) => void;
  onPreviewDoc?: (doc: DocPreview) => void;
}

export function AdminMembersDirectoryDetailProfileTab({
  member,
  status,
  expiryDate,
  onSelectTab,
}: AdminMembersDirectoryDetailProfileTabProps) {
  const t = useTranslations('ADMIN_MEMBERS');
  const locale = useLocale();
  const currencyCode = member.currencyCode ?? 'INR';
  const totalPaidMajor = Math.round((member.totalPaidMinor ?? 0) / 100);
  const dueMajor = Math.round((member.dueFeeMinor ?? 0) / 100);

  return (
    <div className="space-y-6">
      {(member.status === 'Suspended' || member.status === 'Blocked') && (
        <div className="p-4 rounded-xl bg-info-bg border border-info flex items-start gap-3 text-xs">
          <div className="w-10 h-10 rounded-xl bg-card border border-info text-info-text flex items-center justify-center shrink-0">
            <PauseCircle size={22} aria-hidden="true" />
          </div>
          <div>
            <span className="font-bold text-info-text text-sm">Membership Status: {status}</span>
            <p className="text-text-primary mt-1">Current enrollment status recorded in branch directory.</p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 shadow-card">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-bg text-info-text border border-info"><UserRound size={18} aria-hidden="true" /></div>
          <div className="min-w-0">
            <p className="text-xs uppercase font-medium text-text-secondary">Student Contact</p>
            <p className="text-sm font-semibold text-text-primary mt-0.5 truncate">{displayValue(member.email)}</p>
            <p className="text-xs text-text-secondary mt-0.5 font-mono">{displayValue(member.phone)}</p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 shadow-card">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-bg text-purple-text border border-border"><CreditCard size={18} aria-hidden="true" /></div>
          <div className="min-w-0">
            <p className="text-xs uppercase font-medium text-text-secondary">Subscription Plan</p>
            <p className="text-sm font-semibold text-purple-text mt-0.5">{displayValue(member.plan)}</p>
            <p className="text-xs text-text-secondary mt-0.5">Expiry: {expiryDate}</p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 shadow-card">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-bg text-success-text border border-success"><IndianRupee size={18} aria-hidden="true" /></div>
          <div className="min-w-0">
            <p className="text-xs uppercase font-medium text-text-secondary">Fee Status</p>
            <p className={member.feeStatus === 'Due' ? 'text-danger-text font-semibold text-sm mt-0.5' : 'text-success-text font-semibold text-sm mt-0.5'}>
              {member.feeStatus || 'Paid'}
            </p>
            <p className="text-xs text-text-secondary mt-0.5">
              {t('DETAIL_PAID_DUE_SUMMARY', {
                paid: formatAdminMembersDirectoryCurrency(totalPaidMajor, locale, 0, currencyCode),
                due: dueMajor > 0 ? t('DETAIL_DUE_SUFFIX', { due: formatAdminMembersDirectoryCurrency(dueMajor, locale, 0, currencyCode) }) : '',
              })}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 shadow-card">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-bg text-warning-text border border-warning"><Building2 size={18} aria-hidden="true" /></div>
          <div className="min-w-0">
            <p className="text-xs uppercase font-medium text-text-secondary">Assigned Branch</p>
            <p className="text-sm font-semibold text-warning-text mt-0.5">{displayValue(member.branch)}</p>
            <p className="text-xs text-text-secondary mt-0.5">Joined: {displayValue(member.joinDate)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3 shadow-card">
          <div className="flex items-center justify-between border-b border-border pb-2 gap-2">
            <h4 className="font-bold text-primary-text flex items-center gap-2 text-sm"><Armchair size={16} aria-hidden="true" /> Seat &amp; Shift Allotment</h4>
            <span className="font-mono text-xs font-bold text-primary-text bg-primary-subtle border border-border-focus px-2 py-0.5 rounded">
              {member.seat ? `Seat ${member.seat}` : 'Unassigned'}
            </span>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center gap-2">
              <span className="text-text-secondary flex items-center gap-1.5"><Armchair size={14} className="text-primary-text" aria-hidden="true" /> Assigned Seat:</span>
              <span className="font-semibold text-text-primary">{member.seat ? `Seat ${member.seat}` : '—'}</span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-text-secondary flex items-center gap-1.5"><Clock size={14} className="text-warning-text" aria-hidden="true" /> Shift Timing:</span>
              <span className="font-semibold text-text-primary">{displayValue(member.shift)}</span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-text-secondary flex items-center gap-1.5"><Lock size={14} className="text-purple-text" aria-hidden="true" /> Locker:</span>
              <span className="font-medium text-text-primary">{displayValue(member.locker)}</span>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border pb-2 gap-2 mb-3">
              <h4 className="font-bold text-primary-text flex items-center gap-2 text-sm"><ShieldCheck size={16} className="text-success-text" aria-hidden="true" /> Ledger &amp; Records</h4>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center gap-2"><span className="text-text-secondary">Consecutive Absent Days:</span><span className="font-semibold text-text-primary font-mono">{member.consecutiveAbsent ?? 0}</span></div>
              <div className="flex justify-between items-center gap-2"><span className="text-text-secondary">Currency:</span><span className="font-mono text-text-primary">{member.currencyCode ?? 'INR'}</span></div>
            </div>
          </div>
          <div className="pt-3 border-t border-border flex flex-wrap gap-3">
            <button type="button" onClick={() => onSelectTab?.('paymentHistory')} className="text-xs text-primary-text hover:underline font-semibold inline-flex items-center gap-1">
              <FileText size={12} aria-hidden="true" /> View Payment Ledger <ExternalLink size={12} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => onSelectTab?.('activityHistory')} className="text-xs text-primary-text hover:underline font-semibold inline-flex items-center gap-1">
              <span>View Audit Trail</span> <ExternalLink size={12} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

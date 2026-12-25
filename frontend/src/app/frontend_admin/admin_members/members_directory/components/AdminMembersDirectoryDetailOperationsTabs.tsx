'use client';

import type { AdminMemberLedgerResponse } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_ledger.api';
import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import {
  formatHistoricalPaymentPeriod,
  type DocPreview,
  type ReceiptPreview,
} from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryDetailData';
import {
  formatAdminMembersDirectoryCurrency,
  getAdminMembersDirectoryCurrencyMinorDivisor,
} from '@/app/frontend_admin/admin_members/members_directory/utils/formatAdminMembersDirectoryCurrency';
import { displayValue } from '@/lib/display_value';
import { Activity, AlertTriangle, Clock, Eye, FileText, RotateCcw, ShieldCheck } from 'lucide-react';
import { useLocale } from 'next-intl';

interface AdminMembersDirectoryDetailOperationsTabsProps {
  detailTab: string;
  member: AdminMembersMember;
  expiryDate: string;
  ledger: AdminMemberLedgerResponse | null;
  activityFilter: 'all' | 'access' | 'billing' | 'admin';
  onChangeActivityFilter: (filter: 'all' | 'access' | 'billing' | 'admin') => void;
  onPreviewReceipt: (receipt: ReceiptPreview) => void;
  onPreviewDoc?: (doc: DocPreview) => void;
}

export function AdminMembersDirectoryDetailOperationsTabs({
  detailTab,
  member,
  expiryDate,
  ledger,
  activityFilter,
  onChangeActivityFilter,
  onPreviewReceipt,
  onPreviewDoc,
}: AdminMembersDirectoryDetailOperationsTabsProps) {
  const locale = useLocale();
  const currencyCode = member.currencyCode ?? 'INR';
  const payments = ledger?.payments ?? [];
  const incidents = ledger?.incidents ?? [];
  const activities = ledger?.activities ?? [];

  if (detailTab === 'attendance') {
    return (
      <div className="rounded-xl border border-border bg-card p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
          <Clock size={16} className="text-primary-text" aria-hidden="true" /> Attendance Summary
        </div>
        <p className="text-xs text-text-secondary">
          Consecutive absent days recorded: <strong className="text-text-primary font-mono">{member.consecutiveAbsent ?? 0}</strong>. Biometric punch logs will appear here once hardware check-in events are synced.
        </p>
      </div>
    );
  }

  if (detailTab === 'membership') {
    return (
      <div className="rounded-2xl border border-border-focus bg-primary-subtle p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border border-border-focus bg-card text-primary-text mb-2">{member.status} Plan</span>
            <h3 className="text-xl font-bold text-text-primary">{displayValue(member.plan)}</h3>
            <p className="text-xs text-text-secondary mt-1">Assigned Branch: {displayValue(member.branch)}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-text-primary font-mono">
              {formatAdminMembersDirectoryCurrency((member.totalPaidMinor ?? 0) / getAdminMembersDirectoryCurrencyMinorDivisor(currencyCode), locale, getAdminMembersDirectoryCurrencyMinorDivisor(currencyCode) === 1 ? 0 : 2, currencyCode)}
            </p>
            <p className="text-xs text-text-secondary">Total Recorded Payments</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3 pt-3 border-t border-border text-xs">
          <div><span className="text-text-secondary">Admission Date:</span><p className="font-semibold text-text-primary mt-0.5">{displayValue(member.joinDate)}</p></div>
          <div><span className="text-text-secondary">Term Expiry:</span><p className="font-semibold text-warning-text mt-0.5">{expiryDate}</p></div>
          <div><span className="text-text-secondary">Seat &amp; Locker:</span><p className="font-semibold text-text-primary mt-0.5">{member.seat ? `Seat ${member.seat}` : '—'} · {member.locker ? `Locker ${member.locker}` : '—'}</p></div>
        </div>
      </div>
    );
  }

  if (detailTab === 'renewalHistory') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div><h3 className="text-sm font-bold text-text-primary flex items-center gap-2"><RotateCcw size={16} className="text-warning-text" aria-hidden="true" /> Membership Renewal &amp; Fee Log</h3></div>
          <span className="text-xs text-success-text font-semibold bg-success-bg border border-success rounded-full px-3 py-1">{payments.length} Recorded</span>
        </div>
        <div className="w-full overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-highlight text-text-secondary uppercase whitespace-nowrap">
              <tr><th className="p-3 font-semibold">Receipt No</th><th className="p-3 font-semibold">Date</th><th className="p-3 font-semibold">Plan / Shift</th><th className="p-3 font-semibold">Period</th><th className="p-3 font-semibold">Amount</th><th className="p-3 font-semibold">Mode</th><th className="p-3 font-semibold">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {payments.length === 0 ? (
                <tr><td colSpan={7} className="p-6 text-center text-text-secondary">No renewal payments recorded yet.</td></tr>
              ) : (
                payments.map((p) => {
                  const cur = p.currency || currencyCode;
                  const div = getAdminMembersDirectoryCurrencyMinorDivisor(cur);
                  const formattedAmt = formatAdminMembersDirectoryCurrency(Number(p.amountMinor) / div, locale, div === 1 ? 0 : 2, cur);
                  const periodLabel = formatHistoricalPaymentPeriod(p.periodStart, p.periodEnd);
                  const historicalPlan = typeof p.planName === 'string' && p.planName.trim().length > 0 ? p.planName.trim() : null;
                  const historicalShift = typeof p.shiftName === 'string' && p.shiftName.trim().length > 0 ? p.shiftName.trim() : null;
                  return (
                    <tr key={p.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                      <td className="p-3 font-mono font-semibold text-primary-text">{p.receiptNumber}</td>
                      <td className="p-3 text-text-primary">{p.date}</td>
                      <td className="p-3 font-medium text-text-primary">
                        <div>{displayValue(historicalPlan)}</div>
                        {historicalShift ? <div className="text-xs font-normal text-text-secondary">{historicalShift}</div> : null}
                      </td>
                      <td className="p-3 font-semibold text-warning-text whitespace-nowrap">{periodLabel}</td>
                      <td className="p-3 font-bold text-text-primary">{formattedAmt}</td>
                      <td className="p-3 text-text-secondary">{p.mode}{p.ref ? ` · ${p.ref}` : ''}</td>
                      <td className="p-3"><button type="button" onClick={() => onPreviewReceipt({ id: p.receiptNumber, date: p.date, title: historicalPlan ?? p.receiptNumber, amount: formattedAmt, mode: p.mode, ref: p.ref ?? '—' })} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-card text-xs font-semibold text-info-text hover:bg-surface-hover"><Eye size={12} aria-hidden="true" /> View Slip</button></td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (detailTab === 'lostHistory') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-text-primary flex items-center gap-2"><AlertTriangle size={16} className="text-warning-text" aria-hidden="true" /> Property &amp; Compliance Incident Log</h3>
          <span className="inline-flex items-center gap-1 rounded-full border border-success bg-success-bg px-3 py-1 text-xs font-semibold text-success-text"><ShieldCheck size={13} aria-hidden="true" /> {incidents.length} Flag(s)</span>
        </div>
        <div className="w-full overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-highlight text-text-secondary uppercase whitespace-nowrap">
              <tr><th className="p-3 font-semibold">Ref</th><th className="p-3 font-semibold">Date</th><th className="p-3 font-semibold">Item</th><th className="p-3 font-semibold">Reason</th><th className="p-3 font-semibold">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {incidents.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center text-text-secondary">No asset damage or discipline incidents recorded.</td></tr>
              ) : (
                incidents.map((l) => (
                  <tr key={l.id} className="hover:bg-surface-hover">
                    <td className="p-3 font-mono font-semibold text-warning-text">{l.id.slice(0, 8)}</td>
                    <td className="p-3 text-text-secondary">{l.occurredAt.slice(0, 10)}</td>
                    <td className="p-3 font-bold text-text-primary">{l.item}</td>
                    <td className="p-3 text-text-secondary">{l.reason}</td>
                    <td className="p-3">{l.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (detailTab === 'activityHistory') {
    const filtered = activities.filter((a) => activityFilter === 'all' || a.category === activityFilter);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-text-primary flex items-center gap-2"><Activity size={16} className="text-primary-text" aria-hidden="true" /> Member Audit Trail</h3>
          <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1 text-xs">
            {(['all', 'access', 'billing', 'admin'] as const).map((cat) => (
              <button key={cat} type="button" onClick={() => onChangeActivityFilter(cat)} className={`rounded px-2.5 py-1 font-semibold capitalize ${activityFilter === cat ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}>
                {cat === 'all' ? 'All Activities' : cat}
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <p className="rounded-xl border border-border bg-card p-6 text-center text-xs text-text-secondary">No audit activity recorded for this member yet.</p>
        ) : (
          <div className="space-y-3">
            {filtered.map((act) => (
              <div key={act.id} className="rounded-xl border border-border bg-card p-3.5 space-y-1 shadow-card">
                <div className="flex items-center justify-between"><span className="text-xs font-bold text-text-primary">{act.title}</span><span className="text-xs text-text-secondary">{act.occurredAt.slice(0, 10)}</span></div>
                <p className="text-xs text-text-secondary">{act.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (detailTab === 'documents') {
    const docs = member.documents ?? [];
    return (
      <div className="rounded-xl border border-border bg-card p-6 space-y-3">
        <h3 className="text-sm font-bold text-text-primary flex items-center gap-2"><FileText size={16} className="text-primary-text" aria-hidden="true" /> KYC Documentation</h3>
        {docs.length === 0 ? (
          <p className="text-xs text-text-secondary">No uploaded KYC documents found for this member record.</p>
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border bg-surface-highlight">
            {docs.map((doc, idx) => (
              <div key={doc.id ?? `${doc.type}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                <div>
                  <p className="font-semibold text-text-primary">{doc.type}</p>
                  <p className="text-text-secondary font-mono">{doc.fileName || doc.number || '—'}</p>
                </div>
                {onPreviewDoc && (
                  <button
                    type="button"
                    onClick={() => onPreviewDoc({ type: doc.type, number: doc.number ?? '—', fileName: doc.fileName ?? `${doc.type}.pdf`, note: doc.note })}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-primary-text hover:bg-surface-hover"
                  >
                    <Eye size={12} aria-hidden="true" /> Preview
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}

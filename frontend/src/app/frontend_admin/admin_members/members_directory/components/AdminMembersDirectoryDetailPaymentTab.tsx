'use client';

import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import type {
  MemberPaymentRecord,
  ReceiptPreview,
  WaiverSlipPreview,
} from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryDetailData';
import { formatAdminMembersDirectoryCurrency } from '@/app/frontend_admin/admin_members/members_directory/utils/formatAdminMembersDirectoryCurrency';
import { Award, FileText, MessageSquare, Receipt, ShieldCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface AdminMembersDirectoryDetailPaymentTabProps {
  member: AdminMembersMember;
  paymentRecords: readonly MemberPaymentRecord[];
  totalWaivedAmount: number;
  onOpenWaiverModal: () => void;
  onPreviewWaiverSlip: (slip: WaiverSlipPreview) => void;
  onPreviewReceipt: (receipt: ReceiptPreview) => void;
}

export function AdminMembersDirectoryDetailPaymentTab({
  member,
  paymentRecords,
  totalWaivedAmount,
  onOpenWaiverModal,
  onPreviewWaiverSlip,
  onPreviewReceipt,
}: AdminMembersDirectoryDetailPaymentTabProps) {
  const t = useTranslations('ADMIN_MEMBERS');
  const locale = useLocale();
  const currencyCode = member.currencyCode ?? 'INR';
  const totalPaidMajor = Math.round((member.totalPaidMinor ?? 0) / 100);
  const dueMajor = Math.round((member.dueFeeMinor ?? 0) / 100);
  const totalBilledMajor = totalPaidMajor + dueMajor;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 rounded-xl border border-info bg-info-bg">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-info-text" aria-hidden="true" />
            <span className="text-xs font-bold text-info-text">{t('PAYMENT_EXCLUSIVE_TITLE')}</span>
          </div>
          <p className="text-micro text-text-primary mt-0.5">{t('PAYMENT_EXCLUSIVE_DESC')}</p>
        </div>
        <button type="button" onClick={onOpenWaiverModal} className="inline-flex min-h-10 items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs motion-safe:transition-colors shrink-0 shadow-card">
          <Award size={14} aria-hidden="true" /> {t('PAYMENT_GRANT_WAIVER_BTN')}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-success bg-success-bg p-4"><p className="text-xs font-semibold uppercase text-success-text">{t('PAYMENT_TOTAL_BILLED')}</p><p className="mt-1 text-2xl font-bold text-text-primary font-mono">{formatAdminMembersDirectoryCurrency(totalBilledMajor, locale, 0, currencyCode)}</p><p className="text-xs text-text-secondary mt-0.5">{t('PAYMENT_LIFETIME_SUB')}</p></div>
        <div className="rounded-xl border border-info bg-info-bg p-4"><p className="text-xs font-semibold uppercase text-info-text">{t('PAYMENT_TOTAL_PAID')}</p><p className="mt-1 text-2xl font-bold text-text-primary font-mono">{formatAdminMembersDirectoryCurrency(totalPaidMajor, locale, 0, currencyCode)}</p><p className="text-xs text-text-secondary mt-0.5">{t('PAYMENT_SETTLED_SUB')}</p></div>
        <div className="rounded-xl border border-border-focus bg-primary-subtle p-4"><p className="text-xs font-semibold uppercase text-primary">{t('PAYMENT_TOTAL_WAIVED')}</p><p className="mt-1 text-2xl font-bold text-primary font-mono">{formatAdminMembersDirectoryCurrency(totalWaivedAmount, locale, 0, currencyCode)}</p><p className="text-xs text-text-secondary mt-0.5">{t('PAYMENT_WAIVED_SUB')}</p></div>
        <div className={`rounded-xl border p-4 ${dueMajor > 0 ? 'border-danger bg-danger-bg' : 'border-success bg-success-bg'}`}><p className={`text-xs font-semibold uppercase ${dueMajor > 0 ? 'text-danger-text' : 'text-success-text'}`}>{t('PAYMENT_BALANCE_DUE')}</p><p className={`mt-1 text-2xl font-bold font-mono ${dueMajor > 0 ? 'text-danger-text' : 'text-success-text'}`}>{formatAdminMembersDirectoryCurrency(dueMajor, locale, 2, currencyCode)}</p><p className={`text-xs font-semibold mt-0.5 ${dueMajor > 0 ? 'text-danger-text' : 'text-success-text'}`}>{dueMajor > 0 ? 'Pending Dues' : t('PAYMENT_NO_DUES_SUB')}</p></div>
      </div>

      <div className="w-full overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-surface-highlight text-text-secondary uppercase whitespace-nowrap">
            <tr><th className="p-3 font-semibold">Receipt / Memo No</th><th className="p-3 font-semibold">Date</th><th className="p-3 font-semibold">Particulars</th><th className="p-3 font-semibold">Amount</th><th className="p-3 font-semibold">Mode &amp; Ref</th><th className="p-3 font-semibold">Status</th><th className="p-3 font-semibold">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paymentRecords.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-text-secondary">
                  No payment receipts recorded for this member yet.
                </td>
              </tr>
            ) : (
              paymentRecords.map((p) => (
                <tr key={p.id} className={p.isWaiver ? 'bg-info-bg hover:opacity-95 motion-safe:transition-opacity' : 'hover:bg-surface-hover motion-safe:transition-colors'}>
                  <td className="p-3 font-mono font-semibold text-text-primary"><div className="flex items-center gap-1.5">{p.isWaiver && <Award size={13} className="text-info-text shrink-0" aria-hidden="true" />}<span>{p.id}</span></div></td>
                  <td className="p-3 text-text-secondary">{p.date}</td>
                  <td className="p-3 font-medium text-text-primary">{p.title}{p.reason && <p className="text-micro text-info-text font-normal mt-0.5">{p.reason}</p>}</td>
                  <td className={`p-3 font-bold font-mono ${p.isWaiver ? 'text-info-text' : 'text-success-text'}`}>{p.amount}</td>
                  <td className="p-3 text-text-secondary">{p.mode}</td>
                  <td className="p-3"><span className={`inline-flex rounded-full px-2.5 py-0.5 text-micro font-semibold border ${p.isWaiver ? 'border-info bg-info-bg text-info-text' : 'border-success bg-success-bg text-success-text'}`}>{p.status}</span></td>
                  <td className="p-3">
                    <div className="flex items-center gap-1.5">
                      {p.isWaiver ? (
                        <button type="button" onClick={() => onPreviewWaiverSlip({ id: p.id, date: p.date, title: p.title, amount: p.amount.replace('-', ''), category: p.category || 'Special Concession', reason: p.reason || 'Admin Approved' })} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-info bg-info-bg text-micro font-semibold text-info-text hover:opacity-90 motion-safe:transition-opacity">
                          <FileText size={12} aria-hidden="true" /> Concession Order
                        </button>
                      ) : (
                        <button type="button" onClick={() => onPreviewReceipt({ id: p.id, date: p.date, title: p.title, amount: p.amount, mode: p.mode, ref: p.ref })} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-card text-micro font-semibold text-info-text hover:bg-surface-hover motion-safe:transition-colors">
                          <Receipt size={12} aria-hidden="true" /> Receipt
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const msg = encodeURIComponent(p.isWaiver ? `Smart Library Concession Order: ${p.id}\nStudent: ${member.name} (${member.id})\nApproved Waiver: ${p.amount}\nCategory: ${p.category}` : `Smart Library Receipt: ${p.id}\nMember: ${member.name}\nAmount: ${p.amount}\nDate: ${p.date}\nStatus: ${p.status}`);
                          const popup = window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
                          if (popup) popup.opener = null;
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-success bg-success-bg text-micro font-semibold text-success-text hover:opacity-90 motion-safe:transition-opacity"
                        title={p.isWaiver ? 'Share Concession on WhatsApp' : 'Share Receipt on WhatsApp'}
                        aria-label={p.isWaiver ? 'Share Concession on WhatsApp' : 'Share Receipt on WhatsApp'}
                      >
                        <MessageSquare size={12} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

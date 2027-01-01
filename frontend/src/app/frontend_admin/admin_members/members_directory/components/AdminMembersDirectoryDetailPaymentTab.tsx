'use client';

import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import {
  formatHistoricalPaymentPeriod,
  type MemberPaymentRecord,
  type ReceiptPreview,
  type WaiverSlipPreview,
} from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryDetailData';
import { formatAdminMembersDirectoryCurrency } from '@/app/frontend_admin/admin_members/members_directory/utils/formatAdminMembersDirectoryCurrency';
import { displayValue } from '@/lib/display_value';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';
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
  const totalPaidMajor = (member.totalPaidMinor ?? 0) / 100;
  const dueMajor = (member.dueFeeMinor ?? 0) / 100;
  const totalBilledMajor = ((member.totalPaidMinor ?? 0) + (member.dueFeeMinor ?? 0)) / 100;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 rounded-xl border border-info bg-info-bg">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-info-text" aria-hidden="true" />
            <span className="text-xs font-bold text-info-text">{t('PAYMENT_EXCLUSIVE_TITLE')}</span>
          </div>
          <p className="text-xs text-text-primary mt-0.5">{t('PAYMENT_EXCLUSIVE_DESC')}</p>
        </div>
        <button type="button" onClick={onOpenWaiverModal} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-lg bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shrink-0 shadow-card">
          <Award size={14} aria-hidden="true" /> {t('PAYMENT_GRANT_WAIVER_BTN')}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-success bg-success-bg p-4"><p className="text-xs font-semibold uppercase text-success-text">{t('PAYMENT_TOTAL_BILLED')}</p><p className="mt-1 text-2xl font-bold text-text-primary font-mono">{formatAdminMembersDirectoryCurrency(totalBilledMajor, locale, totalBilledMajor % 1 === 0 ? 0 : 2, currencyCode)}</p><p className="text-xs text-text-secondary mt-0.5">{t('PAYMENT_LIFETIME_SUB')}</p></div>
        <div className="rounded-xl border border-info bg-info-bg p-4"><p className="text-xs font-semibold uppercase text-info-text">{t('PAYMENT_TOTAL_PAID')}</p><p className="mt-1 text-2xl font-bold text-text-primary font-mono">{formatAdminMembersDirectoryCurrency(totalPaidMajor, locale, totalPaidMajor % 1 === 0 ? 0 : 2, currencyCode)}</p><p className="text-xs text-text-secondary mt-0.5">{t('PAYMENT_SETTLED_SUB')}</p></div>
        <div className="rounded-xl border border-border-focus bg-primary-subtle p-4"><p className="text-xs font-semibold uppercase text-primary-text">{t('PAYMENT_TOTAL_WAIVED')}</p><p className="mt-1 text-2xl font-bold text-primary-text font-mono">{formatAdminMembersDirectoryCurrency(totalWaivedAmount, locale, 0, currencyCode)}</p><p className="text-xs text-text-secondary mt-0.5">{t('PAYMENT_WAIVED_SUB')}</p></div>
        <div className={`rounded-xl border p-4 ${dueMajor > 0 ? 'border-danger bg-danger-bg' : 'border-success bg-success-bg'}`}><p className={`text-xs font-semibold uppercase ${dueMajor > 0 ? 'text-danger-text' : 'text-success-text'}`}>{t('PAYMENT_BALANCE_DUE')}</p><p className={`mt-1 text-2xl font-bold font-mono ${dueMajor > 0 ? 'text-danger-text' : 'text-success-text'}`}>{formatAdminMembersDirectoryCurrency(dueMajor, locale, 2, currencyCode)}</p><p className={`text-xs font-semibold mt-0.5 ${dueMajor > 0 ? 'text-danger-text' : 'text-success-text'}`}>{dueMajor > 0 ? 'Pending Dues' : t('PAYMENT_NO_DUES_SUB')}</p></div>
      </div>

      <div className="w-full overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-border bg-surface-highlight text-text-secondary uppercase whitespace-nowrap">
            <tr><th className="p-3 font-semibold">Receipt / Memo No</th><th className="p-3 font-semibold">Date</th><th className="p-3 font-semibold">Particulars</th><th className="p-3 font-semibold">Plan / Period</th><th className="p-3 font-semibold">Amount</th><th className="p-3 font-semibold">Mode &amp; Ref</th><th className="p-3 font-semibold">Status</th><th className="p-3 font-semibold">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paymentRecords.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-6 text-center text-text-secondary">
                  No payment receipts recorded for this member yet.
                </td>
              </tr>
            ) : (
              paymentRecords.map((p) => {
                const hasPeriod = Boolean(p.periodStart?.trim() || p.periodEnd?.trim());
                const hasSnapshot = Boolean(p.planName?.trim() || p.shiftName?.trim() || hasPeriod);
                return (
                <tr key={p.id} className={p.isWaiver ? 'bg-info-bg hover:opacity-95 motion-safe:transition-opacity' : 'hover:bg-surface-hover motion-safe:transition-colors'}>
                  <td className="p-3 font-mono font-semibold text-text-primary"><div className="flex items-center gap-1.5">{p.isWaiver && <Award size={13} className="text-info-text shrink-0" aria-hidden="true" />}<span>{p.id}</span></div></td>
                  <td className="p-3 text-text-secondary">{p.date}</td>
                  <td className="p-3 font-medium text-text-primary">{p.title}{p.reason && <p className="text-xs text-info-text font-normal mt-0.5">{p.reason}</p>}</td>
                  <td className="p-3 text-text-secondary">
                    {p.isWaiver || !hasSnapshot ? (
                      <span>—</span>
                    ) : (
                      <div className="space-y-0.5 whitespace-nowrap">
                        <div className="font-medium text-text-primary">{displayValue(p.planName)}</div>
                        <div className="text-xs text-text-secondary">
                          <span>{displayValue(p.shiftName)}</span>
                          {hasPeriod ? <span> · {formatHistoricalPaymentPeriod(p.periodStart, p.periodEnd)}</span> : null}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className={`p-3 font-bold font-mono ${p.isWaiver ? 'text-info-text' : p.status.toUpperCase() === 'REVERSED' || p.status.toUpperCase() === 'VOIDED' ? 'text-danger-text line-through' : 'text-success-text'}`}>{p.amount}</td>
                  <td className="p-3 text-text-secondary">{p.mode}{p.ref && p.ref !== '—' ? <div className="font-mono text-[11px]">{p.ref}</div> : null}</td>
                  <td className="p-3"><span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold border ${p.isWaiver ? 'border-info bg-info-bg text-info-text' : p.status.toUpperCase() === 'REVERSED' || p.status.toUpperCase() === 'VOIDED' ? 'border-danger bg-danger-bg text-danger-text' : p.status.toUpperCase() === 'PENDING' ? 'border-warning bg-warning-bg text-warning-text' : 'border-success bg-success-bg text-success-text'}`}>{p.status}</span></td>
                  <td className="p-3">
                    <div className="flex items-center gap-1.5">
                      {p.isWaiver ? (
                        <button type="button" onClick={() => onPreviewWaiverSlip({ id: p.id, date: p.date, title: p.title, amount: p.amount.replace('-', ''), category: p.category || 'Special Concession', reason: p.reason || 'Admin Approved' })} className="inline-flex min-h-11 items-center gap-1 px-2.5 py-1.5 rounded-lg border border-info bg-info-bg text-xs font-semibold text-info-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity">
                          <FileText size={12} aria-hidden="true" /> Concession Order
                        </button>
                      ) : (
                        <button type="button" onClick={() => onPreviewReceipt({ id: p.id, date: p.date, title: p.title, amount: p.amount, mode: p.mode, ref: p.ref })} className="inline-flex min-h-11 items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-info-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
                          <Receipt size={12} aria-hidden="true" /> Receipt
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const digits = (member.phone ?? '').replace(/\D/g, '');
                          const clean = digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
                          const waPhone = clean.length === 10 ? `91${clean}` : clean;
                          const message = p.isWaiver ? `Smart Library Concession Order: ${p.id}\nStudent: ${member.name} (${member.id})\nApproved Waiver: ${p.amount}\nCategory: ${p.category}` : `Smart Library Receipt: ${p.id}\nMember: ${member.name}\nAmount: ${p.amount}\nDate: ${p.date}\nStatus: ${p.status}`;
                          const msg = encodeURIComponent(message);
                          const target = waPhone ? `https://wa.me/${waPhone}?text=${msg}` : `https://wa.me/?text=${msg}`;
                          const popup = window.open(target, '_blank', 'noopener,noreferrer');
                          if (popup) popup.opener = null;
                          if (waPhone) {
                            recordAdminManualWhatsappDispatch({
                              recipientPhone: waPhone,
                              messageContent: message,
                              messageType: 'fee_receipt',
                              memberId: member.id,
                              branchId: member.branchId,
                            });
                          }
                        }}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-success bg-success-bg text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity"
                        title={p.isWaiver ? 'Share Concession on WhatsApp' : 'Share Receipt on WhatsApp'}
                        aria-label={p.isWaiver ? 'Share Concession on WhatsApp' : 'Share Receipt on WhatsApp'}
                      >
                        <MessageSquare size={12} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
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

'use client';
// Responsibility: Displays live member profile and DB-backed ledger tabs.

import { ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory.query_keys';
import { fetchAdminMemberLedger, grantAdminMemberWaiver } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_ledger.api';
import { AdminMembersDirectoryAvatar } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryAvatar';
import { AdminMembersDirectoryDetailModals } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryDetailModals';
import { AdminMembersDirectoryDetailOperationsTabs } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryDetailOperationsTabs';
import { AdminMembersDirectoryDetailPaymentTab } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryDetailPaymentTab';
import { AdminMembersDirectoryDetailProfileTab } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryDetailProfileTab';
import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import {
  WAIVER_CATEGORY_LABELS,
  type DocPreview,
  type MemberPaymentRecord,
  type ReceiptPreview,
  type WaiverCategory,
  type WaiverSlipPreview,
} from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryDetailData';
import { printMemberDossierHtml } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryDetailHtml';
import {
  formatAdminMembersDirectoryCurrency,
  getAdminMembersDirectoryCurrencyMinorDivisor,
} from '@/app/frontend_admin/admin_members/members_directory/utils/formatAdminMembersDirectoryCurrency';
import { formatAdminMembersDate } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectorySpreadsheet';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { getCurrentUser } from '@/lib/auth';
import { displayValue } from '@/lib/display_value';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Check, Copy, Mail, MessageSquare, Printer } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

interface AdminMembersDirectoryMemberDetailCardProps {
  member: AdminMembersMember;
  detailTab: string;
  onSelectTab?: (tab: string) => void;
}

export function AdminMembersDirectoryMemberDetailCard({ member, detailTab, onSelectTab }: AdminMembersDirectoryMemberDetailCardProps) {
  const t = useTranslations('ADMIN_MEMBERS');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const currencyCode = member.currencyCode ?? 'INR';
  const [previewDoc, setPreviewDoc] = useState<DocPreview | null>(null);
  const [previewReceipt, setPreviewReceipt] = useState<ReceiptPreview | null>(null);
  const [activityFilter, setActivityFilter] = useState<'all' | 'access' | 'billing' | 'admin'>('all');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showWaiverModal, setShowWaiverModal] = useState(false);
  const [waiverCategory, setWaiverCategory] = useState<WaiverCategory>('EWS_ASSISTANCE');
  const [waiverAmount, setWaiverAmount] = useState('1000');
  const [waiverReason, setWaiverReason] = useState('Fee concession approved by Admin.');
  const [previewWaiverSlip, setPreviewWaiverSlip] = useState<WaiverSlipPreview | null>(null);
  const waiverKeyRef = useRef<{ signature: string; key: string } | null>(null);

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(member.id);
  const currentUser = getCurrentUser('admin');
  const ledgerScope = useMemo(
    () => ({ libraryId: currentUser?.libraryId ?? null, branchId: member.branchId ?? null, userId: currentUser?.userId ?? 'anon', role: currentUser?.role ?? 'admin' }),
    [currentUser?.libraryId, currentUser?.role, currentUser?.userId, member.branchId],
  );
  const ledgerQuery = useQuery({
    queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.ledger(member.id, ledgerScope),
    queryFn: () => fetchAdminMemberLedger(member.id),
    enabled: isUuid,
    retry: false,
  });

  const grantWaiverMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: Parameters<typeof grantAdminMemberWaiver>[1]; idempotencyKey: string }) =>
      grantAdminMemberWaiver(member.id, payload, idempotencyKey),
    onSuccess: (created) => {
      waiverKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.ledger(member.id, ledgerScope) });
      void queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all });
      const label = WAIVER_CATEGORY_LABELS[created.category as WaiverCategory] ?? created.category;
      const resolvedCurrency = created.currency || currencyCode;
      const divisor = getAdminMembersDirectoryCurrencyMinorDivisor(resolvedCurrency);
      const formattedAmt = formatAdminMembersDirectoryCurrency(Number(created.amountMinor) / divisor, locale, divisor === 1 ? 0 : 2, resolvedCurrency);
      setShowWaiverModal(false);
      toast.success(`Fee waiver recorded: ${formattedAmt}`, { id: 'admin-member-waiver-success' });
      setPreviewWaiverSlip({
        id: created.receiptNumber,
        date: created.date,
        title: `Special Admin Credit: ${label}`,
        amount: formattedAmt,
        category: label,
        reason: created.reason,
      });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to grant fee waiver', { id: 'admin-member-waiver-invalid' });
    },
  });

  const status = t(({ Active: 'STATUS_ACTIVE', Expired: 'STATUS_EXPIRED', Suspended: 'STATUS_SUSPENDED', Blocked: 'STATUS_BLOCKED' } as const)[member.status] ?? 'STATUS_UNKNOWN');
  const expiryDate = formatAdminMembersDate(member.expiryDate, locale, t('UNKNOWN_DATE'));
  const initials = member.name.trim().slice(0, 2).toUpperCase() || 'ST';

  const paymentRecords = useMemo<MemberPaymentRecord[]>(() => {
    const dbWaivers: MemberPaymentRecord[] = (ledgerQuery.data?.waivers ?? []).map((w) => {
      const label = WAIVER_CATEGORY_LABELS[w.category as WaiverCategory] ?? w.category;
      const cur = w.currency || currencyCode;
      const div = getAdminMembersDirectoryCurrencyMinorDivisor(cur);
      return {
        id: w.receiptNumber,
        date: w.date,
        title: `Special Admin Credit: ${label}`,
        amount: `-${formatAdminMembersDirectoryCurrency(Number(w.amountMinor) / div, locale, div === 1 ? 0 : 2, cur)}`,
        mode: 'Admin Credit Memo',
        ref: 'AUTH-ADMIN',
        status: w.status,
        isWaiver: true,
        category: label,
        reason: w.reason,
      };
    });
    const dbRows: MemberPaymentRecord[] = (ledgerQuery.data?.payments ?? []).map((p) => {
      const cur = p.currency || currencyCode;
      const div = getAdminMembersDirectoryCurrencyMinorDivisor(cur);
      const historicalPlan = typeof p.planName === 'string' && p.planName.trim().length > 0 ? p.planName.trim() : null;
      return {
        id: p.receiptNumber,
        date: p.date,
        title: p.remark || (historicalPlan ? `Subscription Payment (${historicalPlan})` : 'Subscription Payment'),
        amount: formatAdminMembersDirectoryCurrency(Number(p.amountMinor) / div, locale, div === 1 ? 0 : 2, cur),
        mode: p.mode,
        ref: p.ref ?? '—',
        status: p.status,
        isWaiver: false,
        category: 'Subscription',
        reason: p.remark ?? '',
        planName: p.planName ?? null,
        shiftName: p.shiftName ?? null,
        periodStart: p.periodStart ?? null,
        periodEnd: p.periodEnd ?? null,
      };
    });
    return [...dbWaivers, ...dbRows];
  }, [currencyCode, ledgerQuery.data?.payments, ledgerQuery.data?.waivers, locale]);

  const totalWaivedAmount = (ledgerQuery.data?.waivers ?? []).reduce((sum, w) => sum + Number(w.amountMinor) / getAdminMembersDirectoryCurrencyMinorDivisor(w.currency || currencyCode), 0);

  const copyToClipboard = (text: string, label: string) => {
    if (navigator?.clipboard) {
      void navigator.clipboard.writeText(text);
      setCopiedField(label);
      toast.success(`${label} copied to clipboard!`, { id: `admin-member-copy-${label}` });
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleDirectWhatsApp = () => {
    const digits = (member.phone ?? '').replace(/\D/g, '');
    const clean = digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
    const phone = clean.length === 10 ? `91${clean}` : clean;
    const user = getCurrentUser('admin');
    const org = user?.libraryName?.trim() || user?.branchName?.trim() || 'Library';
    const message = `Hello ${member.name}, greetings from ${org} regarding your membership (ID: ${member.id}).`;
    const msg = encodeURIComponent(message);
    const popup = window.open(`https://wa.me/${phone}?text=${msg}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    if (phone) {
      recordAdminManualWhatsappDispatch({
        recipientPhone: phone,
        messageContent: message,
        messageType: 'member_direct',
        memberId: member.id,
        branchId: member.branchId,
      });
    }
  };

  const handleGrantWaiver = () => {
    const amt = parseInt(waiverAmount, 10);
    if (!amt || amt <= 0) {
      toast.error('Please enter a valid concession amount', { id: 'admin-member-waiver-invalid' });
      return;
    }
    const reasonText = waiverReason.trim() || 'Authorized by Admin';
    if (!isUuid) {
      toast.error('Cannot save waiver until this member record is synced with the server.', {
        id: 'admin-member-waiver-unsynced',
      });
      return;
    }
    const sig = `${member.id}:${waiverCategory}:${amt}:${reasonText}`;
    if (waiverKeyRef.current?.signature !== sig) {
      waiverKeyRef.current = { signature: sig, key: createIdempotencyKey() };
    }
    const divisor = getAdminMembersDirectoryCurrencyMinorDivisor(currencyCode);
    grantWaiverMutation.mutate({
      payload: { category: waiverCategory, amountMinor: Math.round(amt * divisor), reason: reasonText },
      idempotencyKey: waiverKeyRef.current.key,
    });
  };

  return (
    <section className="admin-card mt-4 p-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-center gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-primary bg-primary-subtle overflow-hidden font-mono text-lg font-bold text-primary-text shadow-card">
            <AdminMembersDirectoryAvatar photoUrl={member.photoUrl} name={member.name} sizePx={64} className="h-16 w-16 flex items-center justify-center" />
            <div aria-hidden="true" className="absolute -bottom-1 -end-1 flex h-6 w-6 items-center justify-center rounded-full bg-card border border-border text-text-secondary">
              <Camera size={12} aria-hidden="true" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-text-primary">{member.name}</h2>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${member.status === 'Active' ? 'border-success bg-success-bg text-success-text' : member.status === 'Expired' ? 'border-danger bg-danger-bg text-danger-text' : 'border-warning bg-warning-bg text-warning-text'}`}>
                {status}
              </span>
            </div>
            <p className="font-mono text-xs text-text-secondary mt-0.5">ID: {member.id} {member.branch ? `· ${member.branch}` : ''} · Joined {displayValue(member.joinDate)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleDirectWhatsApp} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card" title="Chat on WhatsApp">
            <MessageSquare size={14} aria-hidden="true" /> <span>WhatsApp</span>
          </button>
          {member.email && (
            <a href={`mailto:${member.email}?subject=${encodeURIComponent('Smart Library Membership Update')}&body=${encodeURIComponent(`Dear ${member.name},\n\n`)}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-purple-bg px-3 py-1.5 text-xs font-semibold text-purple-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card">
              <Mail size={14} aria-hidden="true" /> <span>Email</span>
            </a>
          )}
          <button type="button" onClick={() => copyToClipboard(member.phone, 'Phone number')} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            {copiedField === 'Phone number' ? <Check size={13} className="text-success-text" aria-hidden="true" /> : <Copy size={13} className="text-text-secondary" aria-hidden="true" />} <span>Copy Phone</span>
          </button>
          <button type="button" onClick={() => copyToClipboard(member.email, 'Email address')} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            {copiedField === 'Email address' ? <Check size={13} className="text-success-text" aria-hidden="true" /> : <Mail size={13} className="text-text-secondary" aria-hidden="true" />} <span>Copy Email</span>
          </button>
          <button type="button" onClick={() => printMemberDossierHtml(member)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-info bg-info-bg px-3 py-1.5 text-xs font-medium text-info-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <Printer size={13} aria-hidden="true" /> <span>Print Dossier</span>
          </button>
        </div>
      </div>

      {detailTab === 'profile' && <AdminMembersDirectoryDetailProfileTab member={member} status={status} expiryDate={expiryDate} onSelectTab={onSelectTab} onPreviewDoc={setPreviewDoc} />}
      {detailTab === 'paymentHistory' && <AdminMembersDirectoryDetailPaymentTab member={member} paymentRecords={paymentRecords} totalWaivedAmount={totalWaivedAmount} onOpenWaiverModal={() => setShowWaiverModal(true)} onPreviewWaiverSlip={setPreviewWaiverSlip} onPreviewReceipt={setPreviewReceipt} />}
      {detailTab !== 'profile' && detailTab !== 'paymentHistory' && <AdminMembersDirectoryDetailOperationsTabs detailTab={detailTab} member={member} expiryDate={expiryDate} ledger={ledgerQuery.data ?? null} activityFilter={activityFilter} onChangeActivityFilter={setActivityFilter} onPreviewReceipt={setPreviewReceipt} onPreviewDoc={setPreviewDoc} />}

      <AdminMembersDirectoryDetailModals member={member} previewDoc={previewDoc} onCloseDoc={() => setPreviewDoc(null)} previewReceipt={previewReceipt} onCloseReceipt={() => setPreviewReceipt(null)} showWaiverModal={showWaiverModal} onCloseWaiverModal={() => setShowWaiverModal(false)} waiverCategory={waiverCategory} onChangeWaiverCategory={setWaiverCategory} waiverAmount={waiverAmount} onChangeWaiverAmount={setWaiverAmount} waiverReason={waiverReason} onChangeWaiverReason={setWaiverReason} onGrantWaiver={handleGrantWaiver} previewWaiverSlip={previewWaiverSlip} onCloseWaiverSlip={() => setPreviewWaiverSlip(null)} />
    </section>
  );
}

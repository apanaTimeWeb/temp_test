'use client';
// Responsibility: Displays live member profile and DB-backed ledger tabs.

import { ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory.query_keys';
import { fetchAdminMemberLedger } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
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
import { formatAdminMembersDirectoryCurrency } from '@/app/frontend_admin/admin_members/members_directory/utils/formatAdminMembersDirectoryCurrency';
import { formatAdminMembersDate } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectorySpreadsheet';
import { displayValue } from '@/lib/display_value';
import { useQuery } from '@tanstack/react-query';
import { Camera, Check, Copy, Mail, MessageSquare, Printer } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

interface AdminMembersDirectoryMemberDetailCardProps {
  member: AdminMembersMember;
  detailTab: string;
  onEdit?: (member: AdminMembersMember) => void;
  onSelectTab?: (tab: string) => void;
}

export function AdminMembersDirectoryMemberDetailCard({ member, detailTab, onSelectTab }: AdminMembersDirectoryMemberDetailCardProps) {
  const t = useTranslations('ADMIN_MEMBERS');
  const locale = useLocale();
  const [previewDoc, setPreviewDoc] = useState<DocPreview | null>(null);
  const [previewReceipt, setPreviewReceipt] = useState<ReceiptPreview | null>(null);
  const [activityFilter, setActivityFilter] = useState<'all' | 'access' | 'billing' | 'admin'>('all');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [localWaivers, setLocalWaivers] = useState<MemberPaymentRecord[]>([]);
  const [showWaiverModal, setShowWaiverModal] = useState(false);
  const [waiverCategory, setWaiverCategory] = useState<WaiverCategory>('EWS_ASSISTANCE');
  const [waiverAmount, setWaiverAmount] = useState('1000');
  const [waiverReason, setWaiverReason] = useState('Fee concession approved by Admin.');
  const [previewWaiverSlip, setPreviewWaiverSlip] = useState<WaiverSlipPreview | null>(null);

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(member.id);
  const ledgerQuery = useQuery({
    queryKey: ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.ledger(member.id),
    queryFn: () => fetchAdminMemberLedger(member.id),
    enabled: isUuid,
    retry: false,
  });

  const status = t(({ Active: 'STATUS_ACTIVE', Expired: 'STATUS_EXPIRED', Suspended: 'STATUS_SUSPENDED', Blocked: 'STATUS_BLOCKED' } as const)[member.status] ?? 'STATUS_UNKNOWN');
  const expiryDate = formatAdminMembersDate(member.expiryDate, locale, t('UNKNOWN_DATE'));
  const initials = member.name.trim().slice(0, 2).toUpperCase() || 'ST';
  const memberIdClean = member.id.replace(/\D/g, '') || '001';

  const paymentRecords = useMemo<MemberPaymentRecord[]>(() => {
    const dbRows: MemberPaymentRecord[] = (ledgerQuery.data?.payments ?? []).map((p) => ({
      id: p.receiptNumber,
      date: p.date,
      title: p.remark || `Subscription Payment (${member.plan})`,
      amount: formatAdminMembersDirectoryCurrency(Math.round(Number(p.amountMinor) / 100), locale),
      mode: p.mode,
      ref: p.ref ?? '—',
      status: p.status,
      isWaiver: false,
      category: 'Subscription',
      reason: p.remark ?? '',
    }));
    return [...localWaivers, ...dbRows];
  }, [ledgerQuery.data?.payments, localWaivers, locale, member.plan]);

  const totalWaivedAmount = localWaivers.reduce((sum, p) => sum + (parseInt(p.amount.replace(/\D/g, ''), 10) || 0), 0);

  const copyToClipboard = (text: string, label: string) => {
    if (navigator?.clipboard) {
      void navigator.clipboard.writeText(text);
      setCopiedField(label);
      toast.success(`${label} copied to clipboard!`, { id: `admin-member-copy-${label}` });
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleDirectWhatsApp = () => {
    const digits = member.phone.replace(/\D/g, '');
    const clean = digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
    const phone = clean.length === 10 ? `91${clean}` : clean;
    const msg = encodeURIComponent(`Hello ${member.name}, greetings from Smart Library regarding your membership (ID: ${member.id}).`);
    const popup = window.open(`https://wa.me/${phone}?text=${msg}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
  };

  const handleGrantWaiver = () => {
    const amt = parseInt(waiverAmount, 10);
    if (!amt || amt <= 0) {
      toast.error('Please enter a valid concession amount', { id: 'admin-member-waiver-invalid' });
      return;
    }
    const label = WAIVER_CATEGORY_LABELS[waiverCategory];
    const newWaiver: MemberPaymentRecord = {
      id: `WAV-2026-${memberIdClean}${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      title: `Special Admin Credit: ${label}`,
      amount: `-${formatAdminMembersDirectoryCurrency(amt, locale)}`,
      mode: 'Admin Credit Memo',
      ref: 'AUTH-ADMIN',
      status: 'Approved by Admin',
      isWaiver: true,
      category: label,
      reason: waiverReason || 'Authorized by Admin',
    };
    setLocalWaivers((prev) => [newWaiver, ...prev]);
    setShowWaiverModal(false);
    toast.success(`Fee waiver recorded: ${formatAdminMembersDirectoryCurrency(amt, locale)}`, { id: 'admin-member-waiver-success' });
    setPreviewWaiverSlip({ id: newWaiver.id, date: newWaiver.date, title: newWaiver.title, amount: formatAdminMembersDirectoryCurrency(amt, locale), category: label, reason: newWaiver.reason });
  };

  return (
    <section className="admin-card mt-4 p-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-center gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-primary bg-primary-subtle font-mono text-lg font-bold text-primary shadow-card">
            <span>{initials}</span>
            <div title="Member Avatar" className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-card border border-border text-text-secondary">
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
          <button type="button" onClick={handleDirectWhatsApp} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-opacity shadow-card" title="Chat on WhatsApp">
            <MessageSquare size={14} aria-hidden="true" /> <span>WhatsApp</span>
          </button>
          {member.email && (
            <a href={`mailto:${member.email}?subject=${encodeURIComponent('Smart Library Membership Update')}&body=${encodeURIComponent(`Dear ${member.name},\n\n`)}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-purple-bg px-3 py-1.5 text-xs font-semibold text-purple hover:opacity-90 motion-safe:transition-opacity shadow-card">
              <Mail size={14} aria-hidden="true" /> <span>Email</span>
            </a>
          )}
          <button type="button" onClick={() => copyToClipboard(member.phone, 'Phone number')} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover">
            {copiedField === 'Phone number' ? <Check size={13} className="text-success-text" aria-hidden="true" /> : <Copy size={13} className="text-text-secondary" aria-hidden="true" />} <span>Copy Phone</span>
          </button>
          <button type="button" onClick={() => copyToClipboard(member.email, 'Email address')} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover">
            {copiedField === 'Email address' ? <Check size={13} className="text-success-text" aria-hidden="true" /> : <Mail size={13} className="text-text-secondary" aria-hidden="true" />} <span>Copy Email</span>
          </button>
          <button type="button" onClick={() => printMemberDossierHtml(member)} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-info bg-info-bg px-3 py-1.5 text-xs font-medium text-info-text hover:opacity-90">
            <Printer size={13} aria-hidden="true" /> <span>Print Dossier</span>
          </button>
        </div>
      </div>

      {detailTab === 'profile' && <AdminMembersDirectoryDetailProfileTab member={member} status={status} expiryDate={expiryDate} onSelectTab={onSelectTab} onPreviewDoc={setPreviewDoc} />}
      {detailTab === 'paymentHistory' && <AdminMembersDirectoryDetailPaymentTab member={member} paymentRecords={paymentRecords} totalWaivedAmount={totalWaivedAmount} onOpenWaiverModal={() => setShowWaiverModal(true)} onPreviewWaiverSlip={setPreviewWaiverSlip} onPreviewReceipt={setPreviewReceipt} />}
      {detailTab !== 'profile' && detailTab !== 'paymentHistory' && <AdminMembersDirectoryDetailOperationsTabs detailTab={detailTab} member={member} expiryDate={expiryDate} ledger={ledgerQuery.data ?? null} activityFilter={activityFilter} onChangeActivityFilter={setActivityFilter} onPreviewReceipt={setPreviewReceipt} />}

      <AdminMembersDirectoryDetailModals member={member} previewDoc={previewDoc} onCloseDoc={() => setPreviewDoc(null)} previewReceipt={previewReceipt} onCloseReceipt={() => setPreviewReceipt(null)} showWaiverModal={showWaiverModal} onCloseWaiverModal={() => setShowWaiverModal(false)} waiverCategory={waiverCategory} onChangeWaiverCategory={setWaiverCategory} waiverAmount={waiverAmount} onChangeWaiverAmount={setWaiverAmount} waiverReason={waiverReason} onChangeWaiverReason={setWaiverReason} onGrantWaiver={handleGrantWaiver} previewWaiverSlip={previewWaiverSlip} onCloseWaiverSlip={() => setPreviewWaiverSlip(null)} />
    </section>
  );
}

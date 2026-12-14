'use client';

import { AdminCommunicationEmptyState } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationEmptyState';
import AdminCommunicationNoticeModal from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticeModal';
import { AdminCommunicationNoticesBranchBar } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesBranchBar';
import { buildAdminCommunicationNoticeColumns } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesColumns';
import { AdminCommunicationNoticesConfirmDialogs } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesConfirmDialogs';
import { AdminCommunicationNoticesEmergencyBanner } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesEmergencyBanner';
import { AdminCommunicationNoticesKpiGrid } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesKpiGrid';
import { useAdminCommunicationNoticesMutations } from '@/app/frontend_admin/admin_communication/communication_notices/hooks/useAdminCommunicationNoticesMutations';
import useAdminCommunicationNoticesQuery from '@/app/frontend_admin/admin_communication/communication_notices/hooks/useAdminCommunicationNoticesQuery';
import useAdminCommunicationNoticesUnsavedChangesGuard from '@/app/frontend_admin/admin_communication/communication_notices/hooks/useAdminCommunicationNoticesUnsavedChangesGuard';
import { createAdminCommunicationNoticeSchema, type AdminCommunicationNoticeFormValues } from '@/app/frontend_admin/admin_communication/communication_notices/schemas/AdminCommunicationNoticesSchema';
import type { Notice } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import { mapApiNoticesToUi } from '@/app/frontend_admin/admin_communication/communication_notices/utils/AdminCommunicationNoticesDateUtils';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { DataGrid } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { displayValue } from '@/lib/display_value';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Edit2, Plus, Radio, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

export { AdminCommunicationEmptyState };

const BLANK_NOTICE_DEFAULTS: AdminCommunicationNoticeFormValues = {
  title: '',
  message: '',
  validTill: '',
  targetBranch: 'All Branches',
  sendWhatsApp: false,
  sendEmail: false,
  sendSms: false,
};

export function AdminCommunicationNoticesPage() {
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>('admin-communication-admin-communication-notices-page-1-page', 0);
  const t = useTranslations('ADMIN_COMMUNICATION');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { branches, selectedBranch, isAllBranches } = useAdminBranch();

  const branchScope = useMemo(() => ({
    libraryId: (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null,
    branchId: !isAllBranches && selectedBranch?.id ? selectedBranch.id : null,
  }), [selectedBranch, isAllBranches]);
  const noticesQuery = useAdminCommunicationNoticesQuery(true, branchScope);
  const { createNotice, deleteNotice } = useAdminCommunicationNoticesMutations();
  const notices = useMemo<Notice[]>(() => mapApiNoticesToUi(noticesQuery.data ?? []), [noticesQuery.data]);

  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [editItem, setEditItem] = useState<Notice | null>(null);
  const [deleteItem, setDeleteItem] = useState<Notice | null>(null);
  const [broadcastItem, setBroadcastItem] = useState<Notice | null>(null);
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [toast, setToast] = useState('');
  const toastTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams.toString());
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim()); else next.delete('q');
    const nextStr = next.toString();
    const curStr = searchParams.toString();
    if (nextStr !== curStr) {
      router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
    }
  }, [debouncedSearch, pathname, router, searchParams]);

  useEffect(() => () => { if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current); }, []);

  const noticeSchema = useMemo(
    () => createAdminCommunicationNoticeSchema({
      noticeTitleRequired: t('VALIDATION_NOTICE_TITLE_REQUIRED'),
      noticeMessageRequired: t('VALIDATION_NOTICE_MESSAGE_REQUIRED'),
      noticeDateInvalid: t('VALIDATION_NOTICE_DATE_INVALID'),
    }),
    [t]
  );

  const noticeForm = useForm<AdminCommunicationNoticeFormValues>({
    resolver: zodResolver(noticeSchema),
    defaultValues: BLANK_NOTICE_DEFAULTS,
    mode: 'onBlur',
  });

  const handleBlockedNavigation = useCallback((href: string) => { setPendingHref(href); setShowDiscardDialog(true); }, []);
  useAdminCommunicationNoticesUnsavedChangesGuard(showAdd && noticeForm.formState.isDirty, handleBlockedNavigation, noticeForm.formState.isSubmitting);

  const requestCloseForm = () => {
    if (noticeForm.formState.isDirty) { setPendingHref(null); setShowDiscardDialog(true); return; }
    setShowAdd(false); setEditItem(null); setIsEmergencyMode(false); noticeForm.reset(BLANK_NOTICE_DEFAULTS);
  };
  const discardFormDraft = () => {
    const destination = pendingHref; noticeForm.reset(BLANK_NOTICE_DEFAULTS);
    setEditItem(null); setShowAdd(false); setPendingHref(null); setShowDiscardDialog(false); setIsEmergencyMode(false);
    if (destination) router.push(destination);
  };

  const isLoading = noticesQuery.isPending;
  const errorMessage = noticesQuery.isError ? t('NOTICE_UNKNOWN_ERROR') : null;

  const showToast = (message: string) => {
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    setToast(message);
    toastTimeoutRef.current = window.setTimeout(() => { setToast(''); toastTimeoutRef.current = null; }, 3000);
  };

  const openAdd = () => {
    setIsEmergencyMode(false);
    noticeForm.reset({ title: '', message: '', validTill: '', targetBranch: 'All Branches', sendWhatsApp: true, sendEmail: true, sendSms: false, priority: 'STANDARD', isEmergency: false });
    setEditItem(null); setShowAdd(true);
  };

  const openEmergencyBroadcast = () => {
    setIsEmergencyMode(true);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    noticeForm.reset({
      title: 'Urgent: All Library Branches Closed Today Due to Heavy Rainfall',
      message: 'Dear Students, Due to continuous heavy rainfall, severe waterlogging, and safety guidelines from municipal authorities, all Smart Library branch halls will remain CLOSED today. Digital portal and e-resources remain 24x7 active. Next operational advisory by 8:00 PM.',
      validTill: tomorrow.toISOString().slice(0, 10),
      targetBranch: 'All Branches',
      sendWhatsApp: true, sendEmail: true, sendSms: true, priority: 'EMERGENCY', isEmergency: true,
    });
    setEditItem(null); setShowAdd(true);
  };

  const openEdit = useCallback((n: Notice) => {
    const isEmerg = n.priority === 'EMERGENCY' || n.isEmergency || false;
    setIsEmergencyMode(isEmerg);
    noticeForm.reset({
      title: n.title,
      message: n.message,
      validTill: n.validTill,
      targetBranch: n.targetBranch || 'All Branches',
      sendWhatsApp: n.channels?.includes('whatsapp') ?? true,
      sendEmail: n.channels?.includes('email') ?? false,
      sendSms: n.channels?.includes('sms') ?? false,
      priority: n.priority ?? (isEmerg ? 'EMERGENCY' : 'STANDARD'),
      isEmergency: isEmerg,
    });
    setEditItem(n); setShowAdd(true);
  }, [noticeForm]);

  const handleSave = async (values: AdminCommunicationNoticeFormValues) => {
    const validTill = values.validTill;
    const targetBranch = values.targetBranch?.trim() || 'All Branches';
    const channels: Array<'whatsapp' | 'email' | 'sms'> = [];
    if (values.sendWhatsApp) channels.push('whatsapp');
    if (values.sendEmail) channels.push('email');
    if (values.sendSms) channels.push('sms');
    const isEmerg = isEmergencyMode || values.isEmergency || values.priority === 'EMERGENCY';
    const priority = isEmerg ? 'EMERGENCY' : (values.priority || 'STANDARD');

    try {
      const matchedBranch = branches.find((b) => b.name.toLowerCase() === targetBranch.toLowerCase());
      const targetBranchId = matchedBranch?.id ?? selectedBranch?.id ?? branches[0]?.id;
      if (!targetBranchId) {
        showToast(t('NOTICE_CREATE_BLOCKED_TOAST'));
        return;
      }
      await createNotice({
        branchId: targetBranchId,
        title: values.title.trim(),
        message: values.message.trim(),
        validTill,
        priority: isEmerg ? 'URGENT' : priority === 'URGENT' ? 'IMPORTANT' : 'STANDARD',
        channels: channels.length > 0 ? channels.map((c) => c.toUpperCase()) : ['WHATSAPP'],
      });
      await noticesQuery.refetch();
      showToast(t('NOTICE_CREATED', { title: values.title.trim() }));
      setShowAdd(false); setEditItem(null); setIsEmergencyMode(false);
      noticeForm.reset(BLANK_NOTICE_DEFAULTS);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('NOTICE_CREATE_BLOCKED_TOAST'));
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await deleteNotice(deleteItem.id);
      await noticesQuery.refetch();
      showToast(t('NOTICE_DELETED', { title: deleteItem.title }));
      setDeleteItem(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('NOTICE_DELETE_BLOCKED_TOAST'));
    }
  };

  const activeEmergencyNotice = useMemo(
    () => notices.find((n) => (n.priority === 'EMERGENCY' || n.isEmergency) && n.status === 'Active'),
    [notices]
  );

  const filteredNotices = useMemo(() => {
    let list = notices;
    if (!isAllBranches && selectedBranch) {
      list = list.filter((n) => !n.targetBranch || n.targetBranch === 'All Branches' || n.targetBranch.toLowerCase().includes(selectedBranch.name.toLowerCase()));
    }
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((n) => n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q) || (n.targetBranch ? n.targetBranch.toLowerCase().includes(q) : false) || (n.postedBy ? n.postedBy.toLowerCase().includes(q) : false));
  }, [isAllBranches, selectedBranch, notices, debouncedSearch]);

  const colDefs = useMemo(
    () => buildAdminCommunicationNoticeColumns({ t, isDemoMode: false, onEdit: openEdit, onBroadcast: setBroadcastItem, onDelete: setDeleteItem }),
    [t, openEdit]
  );

  return (
    <div className="min-h-screen bg-page p-6 md:p-8">
      {toast && (
        <div className="relative">
          <div className="fixed bottom-6 right-6 z-50 rounded-xl border border-border bg-card px-4 py-3 text-ui font-semibold text-text-primary shadow-toast" role="status" aria-live="polite" aria-atomic="true">{toast}</div>
        </div>
      )}

      <AdminCommunicationNoticeModal showAdd={showAdd} showDiscardDialog={showDiscardDialog} editItem={editItem} noticeForm={noticeForm} isDemoMode={false} branches={branches} isEmergencyMode={isEmergencyMode} onRequestClose={requestCloseForm} onDiscard={discardFormDraft} onStay={() => { setShowDiscardDialog(false); setPendingHref(null); }} onSave={handleSave} />
      <AdminCommunicationNoticesConfirmDialogs deleteItem={deleteItem} broadcastItem={broadcastItem} isDemoMode={false} onCloseDelete={() => setDeleteItem(null)} onConfirmDelete={handleDelete} onCloseBroadcast={() => setBroadcastItem(null)} onConfirmBroadcast={() => showToast(t('NOTICE_BROADCAST_BLOCKED_TOAST'))} />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
            <Radio className="h-3.5 w-3.5 text-primary-text" />
            <span>{t('NOTICE_OFFICIAL_BADGE')}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('NOTICE_PAGE_TITLE')}</h1>
          <p className="text-sm text-text-secondary">{t('NOTICE_PAGE_SUBTITLE')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-testid="admin_communication-emergency-broadcast-btn"
            onClick={openEmergencyBroadcast}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-4 py-2.5 font-semibold text-on-primary shadow-lg hover:opacity-90 border border-danger motion-safe:transition-all"
          >
            <AlertTriangle size={18} strokeWidth={2} className="motion-safe:animate-pulse" />
            <span>{t('NOTICE_EMERGENCY_BROADCAST_BTN')}</span>
          </button>
          <button type="button" data-testid="admin_communication-page-control-012" onClick={openAdd} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-on-primary shadow-sm hover:bg-primary-hover motion-safe:transition-colors">
            <Plus size={18} strokeWidth={2} /> {t('NOTICE_POST_BUTTON')}
          </button>
        </div>
      </div>

      {activeEmergencyNotice && (
        <AdminCommunicationNoticesEmergencyBanner
          title={activeEmergencyNotice.title}
          message={activeEmergencyNotice.message}
          targetBranch={activeEmergencyNotice.targetBranch}
          onRebroadcast={() => showToast('🚨 Re-broadcasting emergency notice to ALL students across network branches via WhatsApp & SMS...')}
        />
      )}

      <AdminCommunicationNoticesKpiGrid
        totalCount={filteredNotices.length}
        activeCount={filteredNotices.filter((n) => n.status === 'Active').length}
        expiredCount={filteredNotices.filter((n) => n.status === 'Expired').length}
        targetScopeLabel={isAllBranches ? t('NOTICE_ALL_BRANCHES') : displayValue(selectedBranch?.name, t('NOTICE_SINGLE_BRANCH'))}
      />

      <AdminCommunicationNoticesBranchBar search={search} onSearchChange={setSearch} />

      <div className="rounded-xl border border-border bg-card overflow-hidden p-4">
        {isLoading ? (
          <div className="py-12 text-center text-text-secondary" role="status">{t('NOTICE_LOADING')}</div>
        ) : errorMessage ? (
          <div className="py-12 text-center">
            <p className="text-danger-text mb-3">{errorMessage}</p>
            <button type="button" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-ui font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors motion-safe:duration-base" onClick={() => { void noticesQuery.refetch(); }}>{t('NOTICE_RETRY')}</button>
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className="py-8 text-center">
            <AdminCommunicationEmptyState testId="admin_communication-page-state-013" iconTestId="admin_communication-page-state-014" titleTestId="admin_communication-page-state-015" title={t('NOTICE_EMPTY')} description={t('NOTICE_EMPTY_DESCRIPTION')} />
            <button type="button" data-testid="admin_communication-page-control-016" onClick={openAdd} className="mt-4 inline-flex min-h-11 items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-hover motion-safe:transition-colors font-medium">
              <Plus size={18} strokeWidth={2} /> {t('NOTICE_POST_BUTTON')}
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-3 md:hidden" aria-label={t('NOTICE_MOBILE_CARD_LIST_ARIA')}>
              {filteredNotices.map((notice) => {
                const isEmerg = notice.priority === 'EMERGENCY' || notice.isEmergency;
                return (
                  <article key={notice.id} className="rounded-xl border border-border bg-surface-highlight/40 p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className={`text-sm font-bold break-words ${isEmerg ? 'text-danger-text' : 'text-text-primary'}`}>{notice.title}</p>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {displayValue(notice.targetBranch, t('NOTICE_ALL_BRANCHES'))} · {notice.validTill}
                        </p>
                      </div>
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${notice.status === 'Active' ? 'border-success bg-success-bg text-success-text' : 'border-border bg-card text-text-secondary'}`}>
                        {notice.status === 'Active' ? t('NOTICE_STATUS_ACTIVE') : t('NOTICE_STATUS_EXPIRED')}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary line-clamp-2">{notice.message}</p>
                    <div className="flex items-center justify-end gap-1.5 border-t border-border pt-2">
                      <button
                        type="button"
                        onClick={() => openEdit(notice)}
                        aria-label={t('NOTICE_ROW_EDIT_ARIA', { title: notice.title })}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-primary hover:bg-surface-hover"
                      >
                        <Edit2 size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteItem(notice)}
                        aria-label={t('NOTICE_ROW_DELETE_ARIA', { title: notice.title })}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="hidden md:block min-w-0 overflow-x-auto rounded-lg border border-border bg-card h-96">
              <DataGrid rowData={filteredNotices} columnDefs={colDefs} rowHeight={56} pagination={true} pageSize={10} page={urlTablePage0} onPageChange={setUrlTablePage0} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
export default AdminCommunicationNoticesPage;

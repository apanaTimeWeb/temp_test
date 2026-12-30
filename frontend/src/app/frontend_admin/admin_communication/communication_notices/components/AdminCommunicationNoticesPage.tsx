'use client';

import { AdminCommunicationEmptyState } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationEmptyState';
import AdminCommunicationNoticeModal from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticeModal';
import { AdminCommunicationNoticesBranchBar } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesBranchBar';
import { buildAdminCommunicationNoticeColumns } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesColumns';
import { AdminCommunicationNoticesConfirmDialogs } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesConfirmDialogs';
import { AdminCommunicationNoticesEmergencyBanner } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesEmergencyBanner';
import { AdminCommunicationNoticesKpiGrid } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesKpiGrid';
import { AdminCommunicationNoticesMobileCards } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesMobileCards';
import { useAdminCommunicationNoticesMutations } from '@/app/frontend_admin/admin_communication/communication_notices/hooks/useAdminCommunicationNoticesMutations';
import useAdminCommunicationNoticesQuery from '@/app/frontend_admin/admin_communication/communication_notices/hooks/useAdminCommunicationNoticesQuery';
import useAdminCommunicationNoticesUnsavedChangesGuard from '@/app/frontend_admin/admin_communication/communication_notices/hooks/useAdminCommunicationNoticesUnsavedChangesGuard';
import { createAdminCommunicationNoticeSchema, type AdminCommunicationNoticeFormValues } from '@/app/frontend_admin/admin_communication/communication_notices/schemas/AdminCommunicationNoticesSchema';
import type { Notice, NoticePriority } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import {
  formatLocalNoticeDateIso,
  mapApiNoticesToUi,
} from '@/app/frontend_admin/admin_communication/communication_notices/utils/AdminCommunicationNoticesDateUtils';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { DataGrid } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { resolveAdminCommunicationNoticesErrorMessage } from '@/app/frontend_admin/admin_communication/communication_notices/utils/resolveAdminCommunicationNoticesErrorMessage';
import { getCurrentUser } from '@/lib/auth';
import { displayValue } from '@/lib/display_value';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Plus, Radio, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

export { AdminCommunicationEmptyState };

const BLANK_NOTICE_DEFAULTS: AdminCommunicationNoticeFormValues = { title: '', message: '', validTill: '', targetBranch: 'All Branches', sendInApp: true, sendPush: false, sendWhatsApp: false, sendEmail: false, sendSms: false };

function buildNoticePayload(values: AdminCommunicationNoticeFormValues, audienceScope: 'ALL_BRANCHES' | 'SINGLE_BRANCH', branchId: string | undefined, isEmergencyMode: boolean) {
  const channels: Array<'IN_APP' | 'PUSH' | 'WHATSAPP' | 'EMAIL' | 'SMS'> = [
    ...(values.sendInApp ? (['IN_APP'] as const) : []), ...(values.sendPush ? (['PUSH'] as const) : []),
    ...(values.sendWhatsApp ? (['WHATSAPP'] as const) : []), ...(values.sendEmail ? (['EMAIL'] as const) : []), ...(values.sendSms ? (['SMS'] as const) : []),
  ];
  const priority: NoticePriority = values.priority ?? (isEmergencyMode || values.isEmergency ? 'EMERGENCY' : 'STANDARD');
  return { audienceScope, ...(audienceScope === 'SINGLE_BRANCH' && branchId ? { branchId } : {}), title: values.title.trim(), message: values.message.trim(), validTill: values.validTill, priority, channels: channels.length > 0 ? channels : ['IN_APP'] };
}

export function AdminCommunicationNoticesPage() {
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>('admin-communication-admin-communication-notices-page-1-page', 0);
  const t = useTranslations('ADMIN_COMMUNICATION');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { branches, selectedBranch, isAllBranches } = useAdminBranch();

  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [editItem, setEditItem] = useState<Notice | null>(null);
  const [deleteItem, setDeleteItem] = useState<Notice | null>(null);
  const [broadcastItem, setBroadcastItem] = useState<Notice | null>(null);
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Expired'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'STANDARD' | 'URGENT' | 'EMERGENCY'>('all');
  const [toastState, setToastState] = useState<{ id: string; message: string } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const currentUser = getCurrentUser('admin');
  const branchScope = useMemo(
    () => ({
      role: currentUser?.role ?? 'admin',
      libraryId: (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUser?.libraryId ?? null,
      branchId: !isAllBranches && selectedBranch?.id ? selectedBranch.id : null,
      userId: currentUser?.userId ?? null,
    }),
    [selectedBranch, isAllBranches, currentUser?.role, currentUser?.libraryId, currentUser?.userId],
  );
  const noticesQuery = useAdminCommunicationNoticesQuery(true, branchScope, { search: debouncedSearch, limit: 100 });
  const { isMutating, createNotice, updateNotice, broadcastNotice, deleteNotice } = useAdminCommunicationNoticesMutations();
  const notices = useMemo<Notice[]>(() => mapApiNoticesToUi(noticesQuery.data ?? []), [noticesQuery.data]);

  useEffect(() => { const timer = setTimeout(() => setDebouncedSearch(search), 300); return () => clearTimeout(timer); }, [search]);
  useEffect(() => {
    const next = new URLSearchParams(searchParams.toString());
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim()); else next.delete('q');
    const nextStr = next.toString();
    if (nextStr !== searchParams.toString()) router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
  }, [debouncedSearch, pathname, router, searchParams]);
  useEffect(() => () => { if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current); }, []);

  const noticeSchema = useMemo(() => createAdminCommunicationNoticeSchema({ noticeTitleRequired: t('VALIDATION_NOTICE_TITLE_REQUIRED'), noticeMessageRequired: t('VALIDATION_NOTICE_MESSAGE_REQUIRED'), noticeDateInvalid: t('VALIDATION_NOTICE_DATE_INVALID') }), [t]);
  const noticeForm = useForm<AdminCommunicationNoticeFormValues>({ resolver: zodResolver(noticeSchema), defaultValues: BLANK_NOTICE_DEFAULTS, mode: 'onBlur' });
  const handleBlockedNavigation = useCallback((href: string) => { setPendingHref(href); setShowDiscardDialog(true); }, []);
  useAdminCommunicationNoticesUnsavedChangesGuard(showAdd && noticeForm.formState.isDirty, handleBlockedNavigation, noticeForm.formState.isSubmitting);

  const requestCloseForm = () => {
    if (noticeForm.formState.isDirty) { setPendingHref(null); setShowDiscardDialog(true); return; }
    setSaveError(null); setShowAdd(false); setEditItem(null); setIsEmergencyMode(false); noticeForm.reset(BLANK_NOTICE_DEFAULTS);
  };
  const discardFormDraft = () => {
    const destination = pendingHref; noticeForm.reset(BLANK_NOTICE_DEFAULTS);
    setSaveError(null); setEditItem(null); setShowAdd(false); setPendingHref(null); setShowDiscardDialog(false); setIsEmergencyMode(false);
    if (destination) router.push(destination);
  };

  const dismissToast = useCallback(() => {
    if (toastTimeoutRef.current !== null) { window.clearTimeout(toastTimeoutRef.current); toastTimeoutRef.current = null; }
    setToastState(null);
  }, []);
  const showToast = (message: string, id = 'notice-toast') => {
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    setToastState((prev) => (prev && prev.id === id && prev.message === message ? prev : { id, message }));
    toastTimeoutRef.current = window.setTimeout(() => { setToastState(null); toastTimeoutRef.current = null; }, 3500);
  };

  const openAdd = () => {
    setSaveError(null);
    setIsEmergencyMode(false);
    noticeForm.reset({ title: '', message: '', validTill: '', targetBranch: 'All Branches', sendInApp: true, sendPush: false, sendWhatsApp: false, sendEmail: false, sendSms: false, priority: 'STANDARD', isEmergency: false });
    setEditItem(null); setShowAdd(true);
  };

  const openEmergencyBroadcast = () => {
    setSaveError(null);
    setIsEmergencyMode(true);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    noticeForm.reset({
      title: 'Urgent: All Library Branches Closed Today Due to Heavy Rainfall',
      message: 'Dear Students, Due to continuous heavy rainfall, severe waterlogging, and safety guidelines from municipal authorities, all library branch halls will remain CLOSED today. Digital portal and e-resources remain 24x7 active. Next operational advisory by 8:00 PM.',
      validTill: formatLocalNoticeDateIso(tomorrow),
      targetBranch: 'All Branches',
      sendInApp: false, sendPush: false, sendWhatsApp: true, sendEmail: true, sendSms: true, priority: 'EMERGENCY', isEmergency: true,
    });
    setEditItem(null); setShowAdd(true);
  };

  const openEdit = useCallback((n: Notice) => {
    const isEmerg = n.priority === 'EMERGENCY' || n.isEmergency || false;
    const isNetworkWide = n.audienceScope === 'ALL_BRANCHES' || !n.branchId;
    setIsEmergencyMode(isEmerg);
    setSaveError(null);
    noticeForm.reset({
      title: n.title, message: n.message, validTill: n.validTill, targetBranch: isNetworkWide ? 'All Branches' : (n.branchId ?? n.targetBranch ?? 'All Branches'),
      sendInApp: n.channels?.includes('in_app') ?? false, sendPush: n.channels?.includes('push') ?? false,
      sendWhatsApp: n.channels?.includes('whatsapp') ?? false, sendEmail: n.channels?.includes('email') ?? false, sendSms: n.channels?.includes('sms') ?? false,
      priority: n.priority ?? (isEmerg ? 'EMERGENCY' : 'STANDARD'), isEmergency: isEmerg,
    });
    setEditItem(n); setShowAdd(true);
  }, [noticeForm]);

  const handleSave = async (values: AdminCommunicationNoticeFormValues) => {
    const targetBranch = values.targetBranch?.trim() || 'All Branches';
    const isNetworkWide = targetBranch === 'All Branches';
    const matchedBranch = !isNetworkWide
      ? branches.find((b) => b.id === targetBranch || b.name.toLowerCase() === targetBranch.toLowerCase())
      : undefined;
    const targetBranchId = isNetworkWide ? undefined : (matchedBranch?.id ?? editItem?.branchId ?? undefined);
    if (!isNetworkWide && !targetBranchId) { const msg = t('NOTICE_SELECT_BRANCH'); setSaveError(msg); showToast(msg, 'notice-branch-err'); return; }
    setSaveError(null);
    try {
      const payload = buildNoticePayload(values, isNetworkWide ? 'ALL_BRANCHES' : 'SINGLE_BRANCH', targetBranchId, isEmergencyMode);
      if (editItem) {
        const res = await updateNotice({ id: editItem.id, body: payload });
        if (!res) return;
        showToast(t('NOTICE_UPDATED', { title: payload.title }), `notice-update-${editItem.id}`);
      } else {
        const res = await createNotice(payload);
        if (!res) return;
        showToast(t('NOTICE_CREATED', { title: payload.title }), 'notice-create');
      }
      setSaveError(null);
      setShowAdd(false); setEditItem(null); setIsEmergencyMode(false); noticeForm.reset(BLANK_NOTICE_DEFAULTS);
    } catch (err) {
      const msg = resolveAdminCommunicationNoticesErrorMessage(err, { network: t('NOTICE_ERROR_NETWORK'), timeout: t('NOTICE_ERROR_TIMEOUT'), generic: t('NOTICE_SAVE_ERROR') });
      setSaveError(msg);
      showToast(msg, 'notice-save-err');
    }
  };

  const handleBroadcastNotice = async (target: Notice | null) => {
    if (!target) return;
    try {
      const res = await broadcastNotice(target.id);
      showToast(t('NOTICE_BROADCASTED', { title: target.title, count: res?.data?.recipientCount ?? 0 }), `notice-broadcast-${target.id}`);
      setBroadcastItem(null);
    } catch (err) {
      showToast(resolveAdminCommunicationNoticesErrorMessage(err, { network: t('NOTICE_ERROR_NETWORK'), timeout: t('NOTICE_ERROR_TIMEOUT'), generic: t('NOTICE_BROADCAST_ERROR') }), 'notice-broadcast-err');
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await deleteNotice(deleteItem.id);
      showToast(t('NOTICE_DELETED', { title: deleteItem.title }), `notice-delete-${deleteItem.id}`);
      setDeleteItem(null);
    } catch (err) {
      showToast(resolveAdminCommunicationNoticesErrorMessage(err, { network: t('NOTICE_ERROR_NETWORK'), timeout: t('NOTICE_ERROR_TIMEOUT'), generic: t('NOTICE_DELETE_BLOCKED_TOAST') }), 'notice-delete-err');
    }
  };

  const activeEmergencyNotice = useMemo(() => notices.find((n) => (n.priority === 'EMERGENCY' || n.isEmergency) && n.status === 'Active'), [notices]);
  const branchScopedNotices = useMemo(() => (
    !isAllBranches && selectedBranch
      ? notices.filter((n) => n.audienceScope === 'ALL_BRANCHES' || (n.branchId && n.branchId === selectedBranch.id) || (!n.branchId && (!n.targetBranch || n.targetBranch === 'All Branches' || n.targetBranch.trim().toLowerCase() === selectedBranch.name.trim().toLowerCase())))
      : notices
  ), [isAllBranches, selectedBranch, notices]);
  const filteredNotices = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return branchScopedNotices.filter((n) => (statusFilter === 'all' || n.status === statusFilter) && (priorityFilter === 'all' || n.priority === priorityFilter) && (!q || n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q) || (n.targetBranch?.toLowerCase().includes(q) ?? false) || (n.postedBy?.toLowerCase().includes(q) ?? false)));
  }, [branchScopedNotices, statusFilter, priorityFilter, debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredNotices.length / 10));
  useEffect(() => {
    if (!noticesQuery.isPending && urlTablePage0 >= totalPages) {
      setUrlTablePage0(0);
    }
  }, [noticesQuery.isPending, urlTablePage0, totalPages, setUrlTablePage0]);

  const colDefs = useMemo(() => buildAdminCommunicationNoticeColumns({ t, onEdit: openEdit, onBroadcast: setBroadcastItem, onDelete: setDeleteItem }), [t, openEdit]);
  const errorMessage = noticesQuery.isError
    ? resolveAdminCommunicationNoticesErrorMessage(noticesQuery.error, {
        network: t('NOTICE_ERROR_NETWORK'),
        timeout: t('NOTICE_ERROR_TIMEOUT'),
        generic: t('NOTICE_UNKNOWN_ERROR'),
      })
    : null;

  return (
    <div className="min-h-screen bg-page p-6 md:p-8">
      {toastState && (
        <div key={toastState.id} data-testid="admin_communication-notice-toast" className="fixed bottom-6 end-6 z-50 flex max-w-sm items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary shadow-toast" role="status" aria-live="polite" aria-atomic="true">
          <span className="flex-1 break-words">{toastState.message}</span>
          <button type="button" onClick={dismissToast} aria-label={t('NOTICE_DISMISS_TOAST_ARIA')} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"><X size={16} aria-hidden="true" /></button>
        </div>
      )}

      <AdminCommunicationNoticeModal showAdd={showAdd} showDiscardDialog={showDiscardDialog} editItem={editItem} noticeForm={noticeForm} branches={branches} isEmergencyMode={isEmergencyMode} submitError={saveError} onRequestClose={requestCloseForm} onDiscard={discardFormDraft} onStay={() => { setShowDiscardDialog(false); setPendingHref(null); }} onSave={handleSave} />
      <AdminCommunicationNoticesConfirmDialogs deleteItem={deleteItem} broadcastItem={broadcastItem} isMutating={isMutating} onCloseDelete={() => setDeleteItem(null)} onConfirmDelete={() => void handleDelete()} onCloseBroadcast={() => setBroadcastItem(null)} onConfirmBroadcast={() => void handleBroadcastNotice(broadcastItem)} />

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
          <button type="button" data-testid="admin_communication-emergency-broadcast-btn" onClick={openEmergencyBroadcast} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-4 py-2.5 font-semibold text-on-danger shadow-lg hover:opacity-90 border border-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all">
            <AlertTriangle size={18} strokeWidth={2} className="motion-safe:animate-pulse" aria-hidden="true" />
            <span>{t('NOTICE_EMERGENCY_BROADCAST_BTN')}</span>
          </button>
          <button type="button" data-testid="admin_communication-page-control-012" onClick={openAdd} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-on-primary shadow-sm hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
            <Plus size={18} strokeWidth={2} /> {t('NOTICE_POST_BUTTON')}
          </button>
        </div>
      </div>

      {activeEmergencyNotice && <AdminCommunicationNoticesEmergencyBanner title={activeEmergencyNotice.title} message={activeEmergencyNotice.message} targetBranch={activeEmergencyNotice.targetBranch} isMutating={isMutating} onRebroadcast={() => setBroadcastItem(activeEmergencyNotice)} />}
      <AdminCommunicationNoticesKpiGrid totalCount={branchScopedNotices.length} activeCount={branchScopedNotices.filter((n) => n.status === 'Active').length} expiredCount={branchScopedNotices.filter((n) => n.status === 'Expired').length} targetScopeLabel={isAllBranches ? t('NOTICE_ALL_BRANCHES') : displayValue(selectedBranch?.name, t('NOTICE_SINGLE_BRANCH'))} />
      <AdminCommunicationNoticesBranchBar search={search} onSearchChange={setSearch} statusFilter={statusFilter} onStatusFilterChange={setStatusFilter} priorityFilter={priorityFilter} onPriorityFilterChange={setPriorityFilter} />

      <div className="rounded-xl border border-border bg-card overflow-hidden p-4">
        {noticesQuery.isPending ? (
          <div className="py-12 text-center text-text-secondary" role="status">{t('NOTICE_LOADING')}</div>
        ) : errorMessage ? (
          <div className="py-12 text-center">
            <p className="text-danger-text mb-3">{errorMessage}</p>
            <button type="button" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors motion-safe:duration-base" onClick={() => { void noticesQuery.refetch(); }}>{t('NOTICE_RETRY')}</button>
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
            <AdminCommunicationNoticesMobileCards notices={filteredNotices} page={urlTablePage0} pageSize={10} onPageChange={setUrlTablePage0} onEdit={openEdit} onBroadcast={setBroadcastItem} onDelete={setDeleteItem} />
            <div className="hidden md:block min-w-0 overflow-x-auto rounded-lg border border-border bg-card min-h-96">
              <DataGrid rowData={filteredNotices} columnDefs={colDefs} rowHeight={56} pagination={true} pageSize={10} page={urlTablePage0} onPageChange={setUrlTablePage0} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
export default AdminCommunicationNoticesPage;

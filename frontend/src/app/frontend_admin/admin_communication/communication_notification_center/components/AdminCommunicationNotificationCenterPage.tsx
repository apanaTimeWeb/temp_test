'use client';

import { AdminCommunicationNotificationCard } from '@/app/frontend_admin/admin_communication/communication_notification_center/components/AdminCommunicationNotificationCard';
import { AdminCommunicationNotificationCreateModal } from '@/app/frontend_admin/admin_communication/communication_notification_center/components/AdminCommunicationNotificationCreateModal';
import { AdminCommunicationNotificationCenterKpis } from '@/app/frontend_admin/admin_communication/communication_notification_center/components/AdminCommunicationNotificationCenterKpis';
import { ADMIN_COMMUNICATION_NOTIFICATION_CATEGORIES } from '@/app/frontend_admin/admin_communication/communication_notification_center/constants/admin_communication_notification_center.constants';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useAdminCommunicationNotificationCenterData } from '@/app/frontend_admin/admin_communication/communication_notification_center/hooks/useAdminCommunicationNotificationCenterData';
import type { AdminCommunicationNotificationCategory } from '@/app/frontend_admin/admin_communication/communication_notification_center/types/AdminCommunicationNotificationCenterTypes';
import {
  countUnreadAdminCommunicationNotifications,
  filterAdminCommunicationNotifications,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/utils/AdminCommunicationNotificationCenterUtils';
import { AlertTriangle, Bell, BellPlus, CheckCheck, Loader2, RefreshCw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const VALID_CATEGORIES = new Set<AdminCommunicationNotificationCategory>(ADMIN_COMMUNICATION_NOTIFICATION_CATEGORIES.map((c) => c.id));
const NOTIFICATION_PAGE_SIZE = 15;

export function AdminCommunicationNotificationCenterPage() {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawCat = searchParams.get('category') as AdminCommunicationNotificationCategory | null;
  const urlCat: AdminCommunicationNotificationCategory = rawCat && VALID_CATEGORIES.has(rawCat) ? rawCat : 'All';
  const urlQ = searchParams.get('q') ?? '';
  const urlUnread = searchParams.get('unread') === '1';
  const rawPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const urlPage = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const [cat, setCat] = useState<AdminCommunicationNotificationCategory>(urlCat);
  const [searchQuery, setSearchQuery] = useState(urlQ);
  const [debouncedSearch, setDebouncedSearch] = useState(urlQ);
  const [unreadOnly, setUnreadOnly] = useState(urlUnread);
  const [page, setPage] = useState(urlPage);
  const [dismissTargetId, setDismissTargetId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const lastPushedUrlRef = useRef<string>(searchParams.toString());

  useEffect(() => {
    const curStr = searchParams.toString();
    if (curStr === lastPushedUrlRef.current) return;
    lastPushedUrlRef.current = curStr;
    setCat(urlCat);
    setSearchQuery(urlQ);
    setDebouncedSearch(urlQ);
    setUnreadOnly(urlUnread);
    setPage(urlPage);
  }, [searchParams, urlCat, urlQ, urlUnread, urlPage]);

  useEffect(() => { const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300); return () => clearTimeout(timer); }, [searchQuery]);
  useEffect(() => {
    const next = new URLSearchParams(searchParams.toString());
    if (cat !== 'All') next.set('category', cat); else next.delete('category');
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim()); else next.delete('q');
    if (unreadOnly) next.set('unread', '1'); else next.delete('unread');
    if (page > 1) next.set('page', String(page)); else next.delete('page');
    const nextStr = next.toString();
    if (nextStr !== searchParams.toString()) {
      lastPushedUrlRef.current = nextStr;
      router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
    }
  }, [cat, debouncedSearch, unreadOnly, page, pathname, router, searchParams]);

  const { notifs, unreadCount: serverUnreadCount, totalAlerts: serverTotalAlerts, highPriorityCount: serverHighPriorityCount, byCategory, isLoading, isFetching, isError, errorMessage, isMarkingAll, pendingMarkReadIds, isDismissing, isCreating, refetch, selectedBranch, isAllBranches, markAllRead, toggleNotificationRead, dismissNotification, createNotification } = useAdminCommunicationNotificationCenterData({ category: cat, search: debouncedSearch, unreadOnly });

  const branchFiltered = notifs.filter((n) => {
    if (isAllBranches || !selectedBranch) return true;
    if (n.branchId) return n.branchId === selectedBranch.id;
    const bName = (n.branch ?? '').trim().toLowerCase();
    return bName === 'all branches' || bName === selectedBranch.name.trim().toLowerCase();
  });
  const filtered = filterAdminCommunicationNotifications(branchFiltered, cat);

  const totalPages = Math.max(1, Math.ceil(filtered.length / NOTIFICATION_PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [page, totalPages]);

  const paginated = filtered.slice((page - 1) * NOTIFICATION_PAGE_SIZE, page * NOTIFICATION_PAGE_SIZE);
  const unread = serverUnreadCount ?? countUnreadAdminCommunicationNotifications(branchFiltered);
  const totalAlerts = serverTotalAlerts ?? branchFiltered.length;
  const highPriorityCount = serverHighPriorityCount ?? branchFiltered.filter((n) => n.priority === 'High' || n.priority === 'Urgent').length;
  const getCategoryCount = (categoryId: AdminCommunicationNotificationCategory): number | null => {
    if (categoryId === 'All') return totalAlerts;
    if (categoryId === 'High Only') return highPriorityCount;
    if (byCategory) return byCategory[categoryId.toLowerCase()] ?? 0;
    if (cat !== 'All' && cat !== categoryId) return null;
    if (unreadOnly) return null;
    return branchFiltered.filter((n) => n.category === categoryId).length;
  };

  return (
    <div className="min-w-0 space-y-6">
      {isError && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{errorMessage || t('NOTIFICATION_LOAD_FAILED')}</span></div>
          <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('NOTIFICATION_RETRY')}</span>
          </button>
        </div>
      )}

      {isLoading && notifs.length === 0 && <div role="status" aria-label={t('NOTIFICATION_LOADING_ARIA')} className="h-24 w-full rounded-xl border border-border bg-card motion-safe:animate-pulse" />}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 id="notification-center-title" className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary flex flex-wrap items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-info-bg border border-info flex items-center justify-center text-primary-text shadow-card"><Bell size={20} aria-hidden="true" /></div>
            <span>{t('NOTIFICATION_CENTER_TITLE')}</span>
            {unread > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning-text bg-warning-bg border border-warning px-2.5 py-0.5 rounded-full">
                <span className="h-2 w-2 rounded-full bg-warning motion-safe:animate-pulse" />
                {t('NOTIFICATION_UNREAD_BADGE', { count: unread })}
              </span>
            )}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-text-secondary">{t('NOTIFICATION_CENTER_UNREAD_COUNT', { count: unread })}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button type="button" data-testid="admin_communication-create-alert-btn" onClick={() => setCreateOpen(true)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-3.5 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card cursor-pointer">
            <BellPlus size={15} strokeWidth={2} aria-hidden="true" />
            <span>{t('NOTIFICATION_CREATE_ALERT_BTN')}</span>
          </button>
          <button type="button" data-testid="admin_communication-page-control-001" onClick={() => void markAllRead()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-text-primary hover:bg-surface-hover hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all disabled:cursor-not-allowed disabled:opacity-40 shadow-card cursor-pointer" disabled={unread === 0 || isMarkingAll}>
            {isMarkingAll ? <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" /> : <CheckCheck size={15} strokeWidth={2} aria-hidden="true" />}
            <span>{t('NOTIFICATION_CENTER_MARK_ALL_READ')}</span>
          </button>
        </div>
      </div>

      <AdminCommunicationNotificationCenterKpis totalAlerts={totalAlerts} unreadCount={unread} highPriorityCount={highPriorityCount} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {ADMIN_COMMUNICATION_NOTIFICATION_CATEGORIES.map((c) => {
            const isSelected = cat === c.id;
            const badgeCount = getCategoryCount(c.id);
            return (
              <button key={c.id} type="button" data-testid={`admin_communication-notification-filter-${c.id.toLowerCase().replaceAll(' ', '-')}`} onClick={() => { setCat(c.id); setPage(1); }} aria-pressed={isSelected} className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${isSelected ? 'border border-primary bg-primary text-on-primary shadow-card' : 'border border-border bg-card text-text-secondary hover:border-primary hover:text-text-primary hover:bg-surface-hover'}`}>
                <span aria-hidden="true" className="text-xs">{c.icon}</span>
                <span>{t(c.labelKey)}</span>
                {badgeCount !== null && (
                  <span className={`ms-0.5 px-1.5 py-0.5 rounded-full text-xs font-bold ${isSelected ? 'bg-surface text-text-primary' : 'bg-surface text-text-secondary border border-border'}`}>{badgeCount}</span>
                )}
              </button>
            );
          })}
          <button type="button" data-testid="admin_communication-notification-filter-unread" aria-pressed={unreadOnly} onClick={() => { setUnreadOnly((v) => !v); setPage(1); }} className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${unreadOnly ? 'border border-warning bg-warning-bg text-warning-text shadow-card' : 'border border-border bg-card text-text-secondary hover:border-primary hover:text-text-primary hover:bg-surface-hover'}`}>
            <span>{t('NOTIFICATION_UNREAD_ONLY_BTN')}</span>
          </button>
        </div>
        <div className="relative min-w-60 max-w-xs self-stretch sm:self-auto">
          <Search size={14} aria-hidden="true" className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input id="adm-communication-notification-center-page-search-query" name="adm-communication-notification-center-page-search-query" maxLength={120} type="text" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }} placeholder={t('NOTIFICATION_SEARCH_PLACEHOLDER')} aria-label={t('NOTIFICATION_SEARCH_ARIA')} className="min-h-11 w-full ps-8 pe-3 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card" />
        </div>
      </div>

      <div className={`space-y-2.5 ${isFetching && notifs.length > 0 ? 'opacity-75 motion-safe:transition-opacity' : ''}`} aria-busy={isFetching}>
        {filtered.length === 0 ? (
          <div data-testid="admin_communication-page-state-003" className="flex flex-col items-center justify-center gap-3 p-12 text-center rounded-2xl border border-dashed border-border bg-card">
            <div data-testid="admin_communication-page-state-004" className="h-12 w-12 rounded-2xl bg-surface flex items-center justify-center text-2xl border border-border">🔔</div>
            <div>
              <p data-testid="admin_communication-page-state-005" className="text-sm font-semibold text-text-primary">{t('NOTIFICATION_CENTER_EMPTY')}</p>
              <p className="text-xs text-text-secondary mt-0.5">{searchQuery.trim() ? t('NOTIFICATION_EMPTY_SEARCH', { query: searchQuery }) : t('NOTIFICATION_EMPTY_CATEGORY')}</p>
            </div>
            {searchQuery.trim() && <button type="button" onClick={() => { setSearchQuery(''); setPage(1); }} className="min-h-11 rounded-lg px-3 text-xs font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{t('NOTIFICATION_CLEAR_SEARCH')}</button>}
          </div>
        ) : (
          <>
            {paginated.map((n) => (
              <AdminCommunicationNotificationCard
                key={n.id}
                notification={n}
                isMarking={pendingMarkReadIds.has(n.id)}
                onMarkRead={(id) => void toggleNotificationRead(id)}
                onDismiss={(id) => setDismissTargetId(id)}
              />
            ))}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-border">
                <span className="text-xs text-text-secondary">{t('NOTIFICATION_PAGE_INFO', { page, totalPages })}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {t('NOTIFICATION_PREV_PAGE')}
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="min-h-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {t('NOTIFICATION_NEXT_PAGE')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Dialog open={dismissTargetId !== null} onOpenChange={(nextOpen) => { if (!nextOpen && !isDismissing) setDismissTargetId(null); }}>
        <DialogContent className="w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4">
          <div className="space-y-1.5">
            <DialogTitle className="text-base font-bold text-text-primary">
              {t('NOTIFICATION_DISMISS_CONFIRM_TITLE')}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-text-secondary">
              {t('NOTIFICATION_DISMISS_CONFIRM_DESC')}
            </DialogDescription>
          </div>
          <DialogFooter className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isDismissing}
              onClick={() => setDismissTargetId(null)}
              className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('NOTIFICATION_DISMISS_CANCEL')}
            </button>
            <button
              type="button"
              disabled={isDismissing}
              onClick={async () => {
                if (!dismissTargetId) return;
                const ok = await dismissNotification(dismissTargetId);
                if (ok) setDismissTargetId(null);
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-danger bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
            >
              {isDismissing && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{t('NOTIFICATION_DISMISS_CONFIRM_ACTION')}</span>
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AdminCommunicationNotificationCreateModal
        open={createOpen}
        isSaving={isCreating}
        activeBranchId={!isAllBranches && selectedBranch?.id ? selectedBranch.id : undefined}
        activeBranchName={!isAllBranches ? selectedBranch?.name : undefined}
        onClose={() => setCreateOpen(false)}
        onSubmit={createNotification}
      />
    </div>
  );
}

export default AdminCommunicationNotificationCenterPage;

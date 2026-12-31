'use client';
import { toast } from 'sonner';
/** Responsibility: Superadmin Libraries Overview Page Client; orchestrates KPI cards, filter controls, semantic table with horizontal actions, and management dialogs. */
import SuperadminLibrariesOverviewSemanticTable from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewSemanticTable';
import { buildLibrariesOverviewColumnDefs } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewColumns';
import { useCallback, useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSuperadminLibrariesOverview } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverview';
import { useSuperadminLibrariesOverviewConfirm } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewConfirm';
import SuperadminLibrariesOverviewPanel from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPanel';
import SuperadminLibrariesOverviewHeader from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewHeader';
import SuperadminLibrariesCreateAccountModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateAccountModal';
import SuperadminLibrariesImpersonateModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesImpersonateModal';
import SuperadminLibrariesOverviewStatsCards from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewStatsCards';
import SuperadminLibrariesOverviewFilterBar from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewFilterBar';
import SuperadminLibrariesOverviewListSkeleton from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewListSkeleton';
import type {
  LibraryMainAdminAccount,
  LibraryOrganizationDetails,
  LibraryPlanOption,
  LibraryPlanSelectionState,
  LibraryProvisioningResult,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';
import type { SuperadminLibrariesLibrary, SuperadminLibrariesPanelMode } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { SUPERADMIN_LIBRARIES_TOASTS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/constants/SuperadminLibrariesOverviewConstants';
import { downloadSuperadminLibrariesCsv, downloadSuperadminLibrariesExcel, printSuperadminLibrariesRoster } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewExportUtils';
import { useTranslations, useLocale } from 'next-intl';

export default function SuperadminLibrariesOverviewPageClient() {
  const locale = useLocale();
  const t = useTranslations('SUPERADMIN_LIBRARIES');
  const confirmAction = useSuperadminLibrariesOverviewConfirm();
  const [selected, setSelected] = useState<SuperadminLibrariesLibrary | null>(null);
  const [panelMode, setPanelMode] = useState<SuperadminLibrariesPanelMode>('view');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => window.clearTimeout(id);
  }, [searchQuery]);
  const { libraries, loading, error, refetch, createLibrary, provisionMainAdmin, impersonateLibrary, updateLibrary, toggleStatus, deleteLibrary } = useSuperadminLibrariesOverview({ search: debouncedSearch, plan: planFilter, status: statusFilter });
  const [impersonateLib, setImpersonateLib] = useState<SuperadminLibrariesLibrary | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams?.get('action') === 'create' || searchParams?.get('create') === 'true') {
      setIsCreateModalOpen(true);
    }
  }, [searchParams]);

  const showToast = useCallback((msg: string, isErr = false) => {
    if (isErr) toast.error(msg, { id: 'superadmin:superadmin_libraries:feedback' });
    else toast.success(msg, { id: 'superadmin:superadmin_libraries:feedback' });
  }, []);

  const handleLibraryCreated = useCallback(async (
    org: LibraryOrganizationDetails,
    adminAccount: LibraryMainAdminAccount,
    planSelection: LibraryPlanSelectionState,
    selectedPlan: LibraryPlanOption | null,
  ): Promise<LibraryProvisioningResult> => {
    const statusMap = {
      Active: 'ACTIVE',
      Trial: 'TRIAL',
      Maintenance: 'MAINTENANCE',
      Suspended: 'SUSPENDED',
    } as const;
    const isTrial = planSelection.isTrial || org.status === 'Trial';
    const appliedPromoCode = !isTrial && planSelection.appliedPromoCode ? planSelection.appliedPromoCode : undefined;
    const createdRes = await createLibrary({
      name: org.libraryName.trim(),
      city: org.city.trim(),
      status: statusMap[org.status],
      ...(planSelection.planId ? { planId: planSelection.planId } : {}),
      billingCycle: planSelection.billingCycle,
      isTrial,
      ...(appliedPromoCode ? { couponCode: appliedPromoCode } : {}),
      organization: {
        legalBusinessName: org.legalBusinessName || null,
        ownerName: org.ownerName || null,
        contactEmail: org.emailAddress || null,
        contactPhone: org.contactNumber || null,
        address: org.address || null,
        state: org.state || null,
        postalCode: org.pincode || null,
        countryCode: org.country || 'IN',
        timezone: org.timeZone || 'Asia/Kolkata',
        taxRegistrationNumber: org.taxRegistrationNumber || null,
        websiteUrl: org.website || null,
      },
    });
    const createdData = (createdRes as { data?: { id?: string; code?: string; status?: string } } | null)?.data;
    const createdLibraryId = createdData?.id ?? '';
    const createdLibraryCode = createdData?.code ?? '—';
    const createdStatus = createdData?.status ?? statusMap[org.status];
    let adminCreated = false;
    let adminUsername: string | undefined;
    let adminError: string | undefined;

    if (createdLibraryId && adminAccount.adminName.trim() && adminAccount.adminEmail.trim()) {
      try {
        const adminRes = await provisionMainAdmin(createdLibraryId, {
          name: adminAccount.adminName.trim(),
          email: adminAccount.adminEmail.trim(),
          ...(adminAccount.mobileNumber.trim() ? { phone: adminAccount.mobileNumber.trim() } : {}),
          ...(adminAccount.tempPassword?.trim() ? { password: adminAccount.tempPassword.trim() } : {}),
        });
        const adminData = (adminRes as { data?: { username?: string } } | null)?.data;
        adminUsername = adminData?.username;
        adminCreated = true;
        showToast(`Library "${org.libraryName.trim()}" (${createdLibraryCode}) and Admin created successfully!`);
      } catch {
        adminError = t('COPY.ERR_ADMIN_PROVISION', { name: org.libraryName.trim() });
        showToast(adminError, true);
      }
    }

    return {
      libraryId: createdLibraryId,
      libraryCode: createdLibraryCode,
      libraryName: org.libraryName.trim(),
      status: createdStatus,
      planName: selectedPlan?.name ?? 'Assigned Plan',
      billingCycle: planSelection.billingCycle,
      isTrial,
      adminCreated,
      adminEmail: adminAccount.adminEmail.trim(),
      ...(appliedPromoCode ? { appliedPromoCode } : {}),
      ...(adminUsername ? { adminUsername } : {}),
      adminStatus: 'Active',
      ...(adminError ? { adminError } : {}),
    };
  }, [createLibrary, provisionMainAdmin, showToast, t]);

  const handleSave = useCallback(async (updated: SuperadminLibrariesLibrary) => {
    try {
      await updateLibrary(updated.id, updated);
      setSelected(updated);
      setPanelMode('view');
      showToast(`Library "${updated.name}" updated successfully!`);
    } catch (caught: unknown) {
      const rec = caught as { statusCode?: unknown; errorCode?: unknown } | null;
      const tag = [
        typeof rec?.statusCode === 'number' ? String(rec.statusCode) : '',
        typeof rec?.errorCode === 'string' && rec.errorCode.trim() ? rec.errorCode.trim() : '',
      ].filter(Boolean).join(' · ');
      showToast(tag ? `${SUPERADMIN_LIBRARIES_TOASTS.UPDATE_ERROR} (${tag})` : SUPERADMIN_LIBRARIES_TOASTS.UPDATE_ERROR, true);
      throw caught;
    }
  }, [showToast, updateLibrary]);

  const handleSuspend = useCallback(async (id: string) => {
    try {
      const cur = libraries.find((l) => l.id === id);
      if (!cur) throw new Error('Not found');
      const curUpper = String(cur.status ?? '').toUpperCase();
      const nextStatus: SuperadminLibrariesLibrary['status'] =
        curUpper === 'ACTIVE' || curUpper === 'TRIAL' ? 'Maintenance' : 'Active';
      await toggleStatus(id);
      setSelected((prev) => prev?.id === id ? { ...cur, status: nextStatus } : prev);
      showToast(`Library "${cur.name}" status changed to ${nextStatus}!`);
    } catch { showToast(SUPERADMIN_LIBRARIES_TOASTS.STATUS_ERROR, true); }
  }, [libraries, showToast, toggleStatus]);

  const handleDuplicateLibrary = useCallback(async (lib: SuperadminLibrariesLibrary) => {
    const confirmed = await confirmAction(
      `Create a basic copy of "${lib.name}"? Only the name ("${lib.name} (Clone)") and city will be copied — plan, contact details, branches, and admin account must be configured separately.`,
      {
        title: 'Duplicate Library Profile',
        confirmLabel: 'Create Copy',
        cancelLabel: t('COPY.CANCEL'),
      },
    );
    if (!confirmed) return;
    const entropy = globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 6).toUpperCase() || Date.now().toString(36).toUpperCase();
    const cloneCode = `LIB-${entropy}`;
    try {
      await createLibrary({
        code: cloneCode,
        name: `${lib.name} (Clone)`,
        city: lib.city?.trim() || lib.location?.split(',')[0]?.trim() || '',
      });
      showToast(`Library cloned cleanly as ${lib.name} (Clone) (${cloneCode})`);
    } catch {
      showToast(t('COPY.ERR_DUPLICATE_LIBRARY'), true);
    }
  }, [confirmAction, createLibrary, showToast, t]);

  const handleDeleteLibrary = useCallback(async (lib: SuperadminLibrariesLibrary) => {
    const confirmed = await confirmAction(
      t('COPY.DELETE_LIBRARY_CONFIRM', { name: lib.name }),
      {
        title: t('COPY.DELETE_LIBRARY_TITLE'),
        confirmLabel: t('COPY.DELETE_LIBRARY_BUTTON'),
        cancelLabel: t('COPY.CANCEL'),
        destructive: true,
      },
    );
    if (!confirmed) return;
    try {
      await deleteLibrary(lib.id);
      setSelected((prev) => (prev?.id === lib.id ? null : prev));
      showToast(t('COPY.DELETE_LIBRARY_SUCCESS', { name: lib.name }));
    } catch {
      showToast(t('COPY.ERR_DELETE_LIBRARY'), true);
    }
  }, [confirmAction, deleteLibrary, showToast, t]);

  const revByCurrency = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of libraries) {
      const cur = (l.currency || 'INR').trim().toUpperCase();
      map.set(cur, (map.get(cur) ?? 0) + (l.revenue || 0));
    }
    return map;
  }, [libraries]);
  const totalRevenue = revByCurrency.get('INR') ?? 0;
  const revenueDisplay = useMemo(() => {
    if (revByCurrency.size === 0) return undefined;
    if (revByCurrency.size === 1 && revByCurrency.has('INR')) return undefined;
    return Array.from(revByCurrency.entries())
      .map(([cur, amt]) => {
        try { return new Intl.NumberFormat(locale, { style: 'currency', currency: cur, maximumFractionDigits: Number.isInteger(amt) ? 0 : 2 }).format(amt); } catch { return `${cur} ${amt.toLocaleString(locale)}`; }
      })
      .join(' + ');
  }, [locale, revByCurrency]);
  const activeCount = libraries.filter((l) => l.status === 'Active').length;
  const totalStudents = libraries.reduce((sum, l) => sum + (l.students || 0), 0);

  const filteredLibraries = useMemo(() => libraries.filter((lib) => {
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      lib.name.toLowerCase().includes(q) ||
      lib.owner.toLowerCase().includes(q) ||
      lib.location.toLowerCase().includes(q) ||
      String(lib.code ?? '').toLowerCase().includes(q);
    const matchPlan = planFilter === 'all' || lib.plan.toLowerCase() === planFilter.toLowerCase();
    const matchStatus = statusFilter === 'all' || lib.status.toLowerCase() === statusFilter.toLowerCase();
    return matchSearch && matchPlan && matchStatus;
  }), [libraries, searchQuery, planFilter, statusFilter]);

  const columnDefinitions = useMemo(
    () =>
      buildLibrariesOverviewColumnDefs({
        locale,
        t,
        onView: (lib) => { setPanelMode('view'); setSelected(lib); },
        onEdit: (lib) => { setPanelMode('edit'); setSelected(lib); },
        onToggleStatus: handleSuspend,
        onImpersonate: (lib) => setImpersonateLib(lib),
        onDuplicate: handleDuplicateLibrary,
        onDelete: (lib) => void handleDeleteLibrary(lib),
        showToast,
      }),
    [handleDeleteLibrary, handleDuplicateLibrary, handleSuspend, locale, showToast, t],
  );

  if (loading && !isCreateModalOpen) return <SuperadminLibrariesOverviewListSkeleton />;

  return (
    <div className="w-full max-w-full min-w-0 pb-10">
      {error && (
        <div className="mb-6 rounded-xl border border-border bg-danger-bg p-4 text-xs text-danger-text flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => void refetch()} className="font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto">
            Retry Query
          </button>
        </div>
      )}
      <SuperadminLibrariesOverviewHeader onCreateNew={() => setIsCreateModalOpen(true)} onExportCsv={() => downloadSuperadminLibrariesCsv(filteredLibraries, 'libraries.csv')} onExportExcel={() => downloadSuperadminLibrariesExcel(filteredLibraries, 'libraries.xls')} onPrintRoster={() => printSuperadminLibrariesRoster(filteredLibraries, 'Registered Facilities')} onRefresh={() => void refetch()} isRefreshing={loading} />
      <SuperadminLibrariesCreateAccountModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} onLibraryCreated={handleLibraryCreated} />
      <SuperadminLibrariesOverviewStatsCards totalCount={libraries.length} activeCount={activeCount} totalStudents={totalStudents} totalRevenue={totalRevenue} revenueDisplay={revenueDisplay} locale={locale} />
      <SuperadminLibrariesOverviewFilterBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} planFilter={planFilter} setPlanFilter={setPlanFilter} statusFilter={statusFilter} setStatusFilter={setStatusFilter} hasActiveFilters={searchQuery !== '' || planFilter !== 'all' || statusFilter !== 'all'} onResetFilters={() => { setSearchQuery(''); setPlanFilter('all'); setStatusFilter('all'); }} onExportCsv={() => downloadSuperadminLibrariesCsv(filteredLibraries, 'libraries.csv')} onExportExcel={() => downloadSuperadminLibrariesExcel(filteredLibraries, 'libraries.xls')} onPrintRoster={() => printSuperadminLibrariesRoster(filteredLibraries, 'Registered Facilities')} filteredCount={filteredLibraries.length} totalCount={libraries.length} planOptions={Array.from(new Set(libraries.map((l) => String(l.plan ?? '').trim()).filter(Boolean)))} />
      <section className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <SuperadminLibrariesOverviewSemanticTable<SuperadminLibrariesLibrary>
          rowData={filteredLibraries}
          columnDefs={columnDefinitions}
          pagination
          paginationPageSize={5}
          getRowId={({ data }) => data.id}
          hideFilter={true}
          onRowClick={(lib) => { setPanelMode('view'); setSelected(lib); }}
        />
      </section>
      {selected && <SuperadminLibrariesOverviewPanel lib={selected} mode={panelMode} onClose={() => setSelected(null)} onSave={handleSave} onSuspend={handleSuspend} />}
      {impersonateLib && <SuperadminLibrariesImpersonateModal library={impersonateLib} onConfirmImpersonate={(payload) => impersonateLibrary(impersonateLib.id, payload)} onClose={() => setImpersonateLib(null)} />}
    </div>
  );
}

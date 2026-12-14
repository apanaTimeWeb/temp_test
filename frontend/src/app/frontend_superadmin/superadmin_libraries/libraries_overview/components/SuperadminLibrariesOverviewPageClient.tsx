'use client';
import { toast } from 'sonner';
/** Responsibility: Superadmin Libraries Overview Page Client; orchestrates KPI cards, filter controls, semantic table with horizontal actions, and management dialogs. */
import SuperadminLibrariesOverviewSemanticTable, { type SemanticColumnDef, type SemanticCellParams } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewSemanticTable';
import { useCallback, useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Building2, Users, IndianRupee, MapPin, Building } from 'lucide-react';
import { useSuperadminLibrariesOverview } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverview';
import SuperadminLibrariesOverviewPanel from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPanel';
import SuperadminLibrariesBranchManagerModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesBranchManagerModal';
import SuperadminLibrariesManagerModulesModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesManagerModulesModal';
import SuperadminLibrariesOverviewHeader from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewHeader';
import SuperadminLibrariesCreateAccountModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateAccountModal';
import SuperadminLibrariesImpersonateModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesImpersonateModal';
import SuperadminLibrariesOverviewActionButtons from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewActionButtons';
import SuperadminLibrariesOverviewStatsCards from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewStatsCards';
import SuperadminLibrariesOverviewFilterBar from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewFilterBar';
import type {
  LibraryMainAdminAccount,
  LibraryProvisioningResult,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';
import { createLibraryAdminAccount } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api';
import { createIdempotencyKey } from '@/lib/api';
import type { SuperadminLibrariesLibrary, SuperadminLibrariesPanelMode, SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { SUPERADMIN_LIBRARIES_TOASTS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/constants/SuperadminLibrariesOverviewConstants';
import { SuperadminLibrariesFormatMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewFormattingUtilities';
import { downloadSuperadminLibrariesCsv, downloadSuperadminLibrariesExcel, printSuperadminLibrariesRoster } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewExportUtils';
import { useTranslations, useLocale } from 'next-intl';

const PLAN_STYLES: Record<string, string> = {
  Enterprise: 'bg-purple-bg text-purple-text border-border',
  Pro:        'bg-primary-subtle text-primary-text border-border',
  Starter:    'bg-info-bg text-info-text border-border',
  Basic:      'bg-surface text-text-secondary border-border',
};

function getSuperadminInteractiveTestIdSuffix(value: unknown): string {
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  for (const field of ['id', 'uuid', 'recordId', 'userId', 'assetId', 'libraryId', 'planId', 'code', 'name']) {
    const candidate = record[field];
    if (typeof candidate === 'string' || typeof candidate === 'number') return String(candidate);
  }
  return 'missing-domain-id';
}

export default function SuperadminLibrariesOverviewPageClient() {
  const locale = useLocale();
  const t = useTranslations('SUPERADMIN_LIBRARIES');
  const { libraries, loading, error, createLibrary, updateLibrary, toggleStatus } = useSuperadminLibrariesOverview();
  
  const [selected, setSelected] = useState<SuperadminLibrariesLibrary | null>(null);
  const [panelMode, setPanelMode] = useState<SuperadminLibrariesPanelMode>('view');
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [branchModalLib, setBranchModalLib] = useState<SuperadminLibrariesLibrary | null>(null);
  const [modulesModalLib, setModulesModalLib] = useState<SuperadminLibrariesLibrary | null>(null);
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

  const handleToggleAdminPanel = useCallback(async (tenantId: string) => {
    const cur = libraries.find((l) => l.id === tenantId);
    if (!cur) return;
    const nextState = !(cur.adminPanelEnabled ?? true);
    await updateLibrary(tenantId, { adminPanelEnabled: nextState });
    setBranchModalLib((prev) => (prev?.id === tenantId ? { ...prev, adminPanelEnabled: nextState } : prev));
    showToast(`Admin Panel for "${cur.name}" is now ${nextState ? 'ENABLED (Multi-Branch)' : 'DISABLED (Manager Desk Mode)'}`);
  }, [libraries, showToast, updateLibrary]);

  const handleAddBranch = useCallback(async (tenantId: string, newBranch: SuperadminBranchRecord) => {
    const cur = libraries.find((l) => l.id === tenantId);
    if (!cur) return;
    const updated = [...(cur.branchList || []), newBranch];
    await updateLibrary(tenantId, { branchList: updated, branches: updated.length });
    setBranchModalLib((prev) => (prev?.id === tenantId ? { ...prev, branchList: updated, branches: updated.length } : prev));
    showToast(`Branch "${newBranch.name}" created under "${cur.owner}"!`);
  }, [libraries, showToast, updateLibrary]);

  const handleSaveModules = useCallback(async (tenantId: string, updatedModules: Record<string, boolean>) => {
    const cur = libraries.find((l) => l.id === tenantId);
    if (!cur) return;
    await updateLibrary(tenantId, { managerModules: updatedModules });
    showToast(`Manager modules updated for "${cur.name}"!`);
  }, [libraries, showToast, updateLibrary]);

  const handleLibraryCreated = useCallback((
    newLib: SuperadminLibrariesLibrary,
    res: LibraryProvisioningResult,
    adminAccount?: LibraryMainAdminAccount,
  ) => {
    void createLibrary({
      code: res.libraryCode || newLib.id,
      name: newLib.name,
      city: newLib.location || 'New Delhi',
    })
      .then(async (createdRes) => {
        const createdObj = (createdRes as { data?: { id?: string }; id?: string } | null);
        const createdLibraryId = createdObj?.data?.id ?? createdObj?.id;
        if (createdLibraryId && adminAccount?.adminName?.trim() && adminAccount?.adminEmail?.trim() && adminAccount?.loginId?.trim()) {
          try {
            await createLibraryAdminAccount(
              createdLibraryId,
              {
                name: adminAccount.adminName.trim(),
                username: adminAccount.loginId.trim(),
                email: adminAccount.adminEmail.trim(),
                ...(adminAccount.mobileNumber?.trim() ? { phone: adminAccount.mobileNumber.trim() } : {}),
                ...(adminAccount.tempPassword?.trim() ? { password: adminAccount.tempPassword.trim() } : {}),
              },
              createIdempotencyKey(),
            );
            showToast(`Library "${newLib.name}" and Admin "${adminAccount.adminName.trim()}" provisioned successfully!`);
            return;
          } catch (adminErr: unknown) {
            showToast(
              `Library "${newLib.name}" created, but Admin creation failed: ${adminErr instanceof Error ? adminErr.message : 'Unknown error'}`,
              true,
            );
            return;
          }
        }
        showToast(`Library "${newLib.name}" provisioned with Tenant ID "${res.tenantId}" and ${res.branchesCreatedCount} branch(es)!`);
      })
      .catch((err: unknown) => {
        showToast(err instanceof Error ? err.message : 'Failed to create library', true);
      });
  }, [createLibrary, showToast]);

  const handleSave = useCallback(async (updated: SuperadminLibrariesLibrary) => {
    try {
      await updateLibrary(updated.id, updated);
      setSelected(updated);
      setPanelMode('view');
      showToast(`Library "${updated.name}" updated successfully!`);
    } catch { showToast(SUPERADMIN_LIBRARIES_TOASTS.UPDATE_ERROR, true); }
  }, [showToast, updateLibrary]);

  const handleSuspend = useCallback(async (id: string) => {
    try {
      const cur = libraries.find((l) => l.id === id);
      if (!cur) throw new Error('Not found');
      await toggleStatus(id);
      const nextStatus = cur.status === 'Active' ? 'Maintenance' : 'Active';
      setSelected((prev) => prev?.id === id ? { ...cur, status: nextStatus } : prev);
      showToast(`Library "${cur.name}" status changed to ${nextStatus}!`);
    } catch { showToast(SUPERADMIN_LIBRARIES_TOASTS.STATUS_ERROR, true); }
  }, [libraries, showToast, toggleStatus]);

  const handleDuplicateLibrary = useCallback((lib: SuperadminLibrariesLibrary) => {
    const cloneId = `LIB-${Math.floor(1000 + Math.random() * 9000)}`;
    const cloned: SuperadminLibrariesLibrary = {
      ...lib,
      id: cloneId,
      name: `${lib.name} (Clone)`,
      joinedAt: new Date().toISOString().split('T')[0],
      students: 0,
      revenue: 0,
    };
    handleLibraryCreated(cloned, {
      tenantId: cloneId,
      libraryCode: cloneId,
      adminEmail: `admin@${cloneId.toLowerCase()}.libraryos.com`,
      invitationUrl: `https://app.libraryos.com/invite?token=tok_${cloneId}`,
      invitationToken: `tok_${cloneId}`,
      provisionedAt: new Date().toISOString(),
      branchesCreatedCount: lib.branches || 1,
      status: 'provisioned',
    });
    showToast(`Library configuration cloned as ${cloned.name} (${cloneId})`);
  }, [handleLibraryCreated, showToast]);

  const totalRevenue = libraries.reduce((sum, l) => sum + l.revenue, 0);
  const activeCount = libraries.filter((l) => l.status === 'Active').length;
  const totalStudents = libraries.reduce((sum, l) => sum + (l.students || 0), 0);

  const filteredLibraries = useMemo(() => libraries.filter((lib) => {
    const matchSearch = !searchQuery.trim() || lib.name.toLowerCase().includes(searchQuery.toLowerCase()) || lib.owner.toLowerCase().includes(searchQuery.toLowerCase()) || lib.location.toLowerCase().includes(searchQuery.toLowerCase());
    const matchPlan = planFilter === 'all' || lib.plan.toLowerCase() === planFilter.toLowerCase();
    const matchStatus = statusFilter === 'all' || lib.status.toLowerCase() === statusFilter.toLowerCase();
    return matchSearch && matchPlan && matchStatus;
  }), [libraries, searchQuery, planFilter, statusFilter]);

  const columnDefinitions = useMemo<SemanticColumnDef<SuperadminLibrariesLibrary>[]>(() => [
    {
      headerName: t('COPY.LIBRARY_NAME'),
      field: 'name',
      flex: 2,
      minWidth: 220,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => {
        const plan = p.data?.plan ?? 'Basic';
        const planCls = PLAN_STYLES[plan] ?? PLAN_STYLES.Basic;
        const initials = p.data?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'LB';
        return (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs bg-primary-subtle text-primary-text border border-border shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-text-primary text-sm truncate">{p.data?.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-bold border uppercase tracking-wider ${planCls}`}>{plan}</span>
                <span className="text-xs text-text-secondary truncate">{p.data?.owner}</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className={`px-1.5 py-0.5 rounded text-xs font-bold border uppercase tracking-wider ${p.data?.adminPanelEnabled ?? true ? 'bg-success-bg text-success-text border-border' : 'bg-warning-bg text-warning-text border-border'}`}>
                  {p.data?.adminPanelEnabled ?? true ? 'Admin: ON' : 'Admin: OFF'}
                </span>
                <button type="button" onClick={(e) => { e.stopPropagation(); if (p.data) setBranchModalLib(p.data); }} className="text-xs text-info-text hover:underline font-medium cursor-pointer">
                  {p.data?.branchList?.length || p.data?.branches || 1} Branches
                </button>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      headerName: t('COPY.LOCATION'),
      field: 'location',
      flex: 1.4,
      minWidth: 150,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => (
        <div className="flex items-center gap-1.5 text-xs text-text-secondary"><MapPin size={13} className="text-primary-text shrink-0" /><span className="truncate">{p.data?.location}</span></div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_CAPACITY_BRANCHES_USERS'),
      flex: 1.3,
      minWidth: 140,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => (
        <div className="flex flex-col gap-0.5 justify-center">
          <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary"><Building size={12} className="text-primary-text shrink-0" /><span>{p.data?.branches} Branches</span></div>
          <div className="flex items-center gap-1.5 text-xs text-text-secondary"><Users size={11} className="text-info-text shrink-0" /><span>{p.data?.students?.toLocaleString() ?? 0} Students</span></div>
        </div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_LTV_REVENUE_SAMPLE'),
      field: 'revenue',
      flex: 1.1,
      minWidth: 130,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => (
        <div className="flex items-center gap-1 font-bold text-warning-text text-xs sm:text-sm"><IndianRupee size={13} className="text-warning-text shrink-0" /><span>{SuperadminLibrariesFormatMajorPreviewCurrency(p.data?.revenue ?? 0, 'INR', locale)}</span></div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_STATUS'),
      field: 'status',
      flex: 1,
      minWidth: 110,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => {
        const isActive = String(p.data?.status ?? '').toUpperCase() === 'ACTIVE';
        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${isActive ? 'bg-success-bg text-success-text border-border' : 'bg-warning-bg text-warning-text border-border'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-success motion-safe:animate-pulse' : 'bg-warning-text'}`} />
            <span>{isActive ? 'Active' : 'Maintenance'}</span>
          </span>
        );
      },
    },
    {
      headerName: 'Actions',
      field: 'id',
      flex: 2.5,
      minWidth: 380,
      sortable: false,
      filter: false,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => {
        if (!p.data) return null;
        return (
          <SuperadminLibrariesOverviewActionButtons
            library={p.data}
            testIdSuffix={getSuperadminInteractiveTestIdSuffix(p.data)}
            onView={(lib) => { setPanelMode('view'); setSelected(lib); }}
            onEdit={(lib) => { setPanelMode('edit'); setSelected(lib); }}
            onToggleStatus={(id) => void handleSuspend(id)}
            onManageBranches={(lib) => setBranchModalLib(lib)}
            onConfigureModules={(lib) => setModulesModalLib(lib)}
            onToggleAdminPanel={(id) => void handleToggleAdminPanel(id)}
            onImpersonate={(lib) => setImpersonateLib(lib)}
            onDuplicate={handleDuplicateLibrary}
            showToast={showToast}
          />
        );
      },
    },
  ], [handleDuplicateLibrary, handleSuspend, handleToggleAdminPanel, locale, showToast, t]);

  if (loading) return <div className="rounded-2xl border border-border bg-card p-8 text-center text-secondary">{t('COPY.LOADING_SAMPLE_LIBRARY_RECORDS')}</div>;

  return (
    <div className="w-full max-w-full min-w-0 pb-10">
      {error && <div className="mb-6 rounded-xl border border-border bg-danger-bg p-4 text-xs text-danger-text">{error}</div>}
      <SuperadminLibrariesOverviewHeader onCreateNew={() => setIsCreateModalOpen(true)} onExportCsv={() => downloadSuperadminLibrariesCsv(filteredLibraries, 'libraries.csv')} onExportExcel={() => downloadSuperadminLibrariesExcel(filteredLibraries, 'libraries.xls')} onPrintRoster={() => printSuperadminLibrariesRoster(filteredLibraries, 'Registered Facilities')} />
      <SuperadminLibrariesCreateAccountModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} onLibraryCreated={handleLibraryCreated} existingCodes={libraries.map((l) => l.id)} />
      <SuperadminLibrariesOverviewStatsCards totalCount={libraries.length} activeCount={activeCount} totalStudents={totalStudents} totalRevenue={totalRevenue} locale={locale} />
      <SuperadminLibrariesOverviewFilterBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} planFilter={planFilter} setPlanFilter={setPlanFilter} statusFilter={statusFilter} setStatusFilter={setStatusFilter} hasActiveFilters={searchQuery !== '' || planFilter !== 'all' || statusFilter !== 'all'} onResetFilters={() => { setSearchQuery(''); setPlanFilter('all'); setStatusFilter('all'); }} onExportCsv={() => downloadSuperadminLibrariesCsv(filteredLibraries, 'libraries.csv')} onExportExcel={() => downloadSuperadminLibrariesExcel(filteredLibraries, 'libraries.xls')} onPrintRoster={() => printSuperadminLibrariesRoster(filteredLibraries, 'Registered Facilities')} filteredCount={filteredLibraries.length} totalCount={libraries.length} />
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
      {branchModalLib && <SuperadminLibrariesBranchManagerModal lib={branchModalLib} onClose={() => setBranchModalLib(null)} onToggleAdminPanel={handleToggleAdminPanel} onAddBranch={handleAddBranch} />}
      {modulesModalLib && <SuperadminLibrariesManagerModulesModal lib={modulesModalLib} onClose={() => setModulesModalLib(null)} onSaveModules={handleSaveModules} />}
      {impersonateLib && <SuperadminLibrariesImpersonateModal library={impersonateLib} onClose={() => setImpersonateLib(null)} />}
    </div>
  );
}

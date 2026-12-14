'use client';
import { toast } from 'sonner';
/** Responsibility: Superadmin Libraries Overview Page Client; orchestrates KPI cards, filter controls, semantic table with horizontal actions, and management dialogs. */
import SuperadminLibrariesOverviewSemanticTable from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewSemanticTable';
import { buildLibrariesOverviewColumnDefs } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewColumns';
import { useCallback, useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSuperadminLibrariesOverview } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverview';
import SuperadminLibrariesOverviewPanel from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPanel';
import SuperadminLibrariesBranchManagerModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesBranchManagerModal';
import SuperadminLibrariesManagerModulesModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesManagerModulesModal';
import SuperadminLibrariesOverviewHeader from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewHeader';
import SuperadminLibrariesCreateAccountModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateAccountModal';
import SuperadminLibrariesImpersonateModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesImpersonateModal';
import SuperadminLibrariesOverviewStatsCards from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewStatsCards';
import SuperadminLibrariesOverviewFilterBar from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewFilterBar';
import type {
  LibraryMainAdminAccount,
  LibraryProvisioningResult,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';
import type { SuperadminLibrariesLibrary, SuperadminLibrariesPanelMode, SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { SUPERADMIN_LIBRARIES_TOASTS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/constants/SuperadminLibrariesOverviewConstants';
import { downloadSuperadminLibrariesCsv, downloadSuperadminLibrariesExcel, printSuperadminLibrariesRoster } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewExportUtils';
import { useTranslations, useLocale } from 'next-intl';

export default function SuperadminLibrariesOverviewPageClient() {
  const locale = useLocale();
  const t = useTranslations('SUPERADMIN_LIBRARIES');
  const { libraries, loading, error, createLibrary, provisionMainAdmin, updateLibrary, toggleStatus } = useSuperadminLibrariesOverview();
  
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

  const handleLibraryCreated = useCallback(async (
    newLib: SuperadminLibrariesLibrary,
    res: LibraryProvisioningResult,
    adminAccount?: LibraryMainAdminAccount,
  ) => {
    try {
      const createdRes = await createLibrary({
        code: res.libraryCode || newLib.id,
        name: newLib.name,
        city: newLib.location || 'New Delhi',
      });
      const createdObj = createdRes as { data?: { id?: string }; id?: string } | null;
      const createdLibraryId = createdObj?.data?.id ?? createdObj?.id;
      if (createdLibraryId && adminAccount?.adminName?.trim() && adminAccount?.adminEmail?.trim() && adminAccount?.loginId?.trim()) {
        try {
          await provisionMainAdmin(createdLibraryId, {
            name: adminAccount.adminName.trim(),
            username: adminAccount.loginId.trim(),
            email: adminAccount.adminEmail.trim(),
            ...(adminAccount.mobileNumber?.trim() ? { phone: adminAccount.mobileNumber.trim() } : {}),
            ...(adminAccount.tempPassword?.trim() ? { password: adminAccount.tempPassword.trim() } : {}),
          });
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
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to create library', true);
    }
  }, [createLibrary, provisionMainAdmin, showToast]);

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
    const entropy = globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 6).toUpperCase() || Date.now().toString(36).toUpperCase();
    const cloneId = `LIB-${entropy}`;
    const cloned: SuperadminLibrariesLibrary = {
      ...lib,
      id: cloneId,
      name: `${lib.name} (Clone)`,
      joinedAt: new Date().toISOString().split('T')[0],
      students: 0,
      revenue: 0,
    };
    void handleLibraryCreated(cloned, {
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

  const columnDefinitions = useMemo(
    () =>
      buildLibrariesOverviewColumnDefs({
        locale,
        t,
        onView: (lib) => { setPanelMode('view'); setSelected(lib); },
        onEdit: (lib) => { setPanelMode('edit'); setSelected(lib); },
        onToggleStatus: handleSuspend,
        onManageBranches: (lib) => setBranchModalLib(lib),
        onConfigureModules: (lib) => setModulesModalLib(lib),
        onToggleAdminPanel: handleToggleAdminPanel,
        onImpersonate: (lib) => setImpersonateLib(lib),
        onDuplicate: handleDuplicateLibrary,
        showToast,
      }),
    [handleDuplicateLibrary, handleSuspend, handleToggleAdminPanel, locale, showToast, t],
  );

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

'use client';
// RESPONSIBILITY: Top-level interactive view for Manager Members Directory, wiring query state, filters, table, and profile actions.
import { exportManagerMembersDirectoryReport } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { ManagerMembersDirectoryBulkToolbar } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryBulkToolbar';
import { ManagerMembersDirectoryBulkWhatsAppModal } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryBulkWhatsAppModal';
import { ManagerMembersDirectoryHeader } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryHeader';
import { ManagerMembersDirectoryKpiSection } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryKpiSection';
import { ManagerMembersDirectoryProfileSection } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryProfileSection';
import { ManagerMembersDirectorySupportingSections } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectorySupportingSections';
import {
  ManagerMembersDirectoryTable,
  type MemberSortField,
} from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryTable';
import ManagerMembersDirectoryTimeHorizonBar from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryTimeHorizonBar';
import { ManagerMembersDirectoryLoadingState } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_states/ManagerMembersDirectoryLoadingState';
import { useManagerMembersDirectoryBulkWhatsApp } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryBulkWhatsApp';
import { useManagerMemberDirectoryPageState } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryPageState';
import { useManagerMembersDirectoryTimeFilter } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryTimeFilter';
import type { ManagerMembersDirectoryRouteQueryProps } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryComponentTypes';
import { triggerDirectoryCsvDownload } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryCsvExport';
import { isDirectoryActionable4xx, isExpiryWithinDays, resolveDirectoryErrorKey, resolveDirectoryJoinDateBounds } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDateFormatting';
import { splitIndividualFilterTokens } from '@/components/ui/select/MultiSelectDropdown';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export default function ManagerMembersDirectoryPage(_routeQuery: ManagerMembersDirectoryRouteQueryProps) {
  const tManagerUi = useTranslations('manager.manager_member_directory.ui');
  const tErrors = useTranslations('manager.manager_member_directory.errors');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [planFilter, setPlanFilter] = useState('all');
  const [shiftFilters, setShiftFilters] = useState<string[]>([]);
  const [genderFilter, setGenderFilter] = useState('all');
  const [expiryFilter, setExpiryFilter] = useState('all');
  const [sortField, setSortField] = useState<MemberSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [timeHorizon, setTimeHorizon] = useState<'all' | 'today' | 'this_week' | 'this_month' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const joinDateBounds = useMemo(
    () => resolveDirectoryJoinDateBounds(timeHorizon, customStartDate, customEndDate),
    [timeHorizon, customStartDate, customEndDate],
  );
  const serverExpiringWithinDays = expiryFilter === '7days' ? 7 : expiryFilter === '30days' ? 30 : undefined;
  const serverShiftParam = shiftFilters.length > 0 ? shiftFilters.join(',') : 'all';
  const serverFilters = useMemo(() => ({
    page: page + 1,
    limit: pageSize,
    plan: planFilter,
    shift: serverShiftParam,
    gender: genderFilter,
    expiringWithinDays: serverExpiringWithinDays,
    ...joinDateBounds,
  }), [page, pageSize, planFilter, serverShiftParam, genderFilter, serverExpiringWithinDays, joinDateBounds]);

  const {
    activeTab, setActiveTab, searchQuery, setSearchQuery, debouncedSearchQuery,
    profileSearch, setProfileSearch, members, serverTotal, serverSummary, catalogPlanNames, catalogShiftNames, profileMember, tenantScope,
    updateMember, updateMemberStatus, graduateMember, isLoading, isError, error, refetch,
  } = useManagerMemberDirectoryPageState(_routeQuery, serverFilters);
  const editIntent = _routeQuery.view === 'edit';
  const livePlanFilterOptions = useMemo(
    () => Array.from(new Set(catalogPlanNames.map((n) => n.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [catalogPlanNames],
  );
  const liveShiftFilterOptions = useMemo(() => {
    const apiNames = splitIndividualFilterTokens(catalogShiftNames);
    if (apiNames.length > 0) return apiNames.sort((a, b) => a.localeCompare(b));
    return splitIndividualFilterTokens(members.map((m) => m.shift)).sort((a, b) => a.localeCompare(b));
  }, [catalogShiftNames, members]);

  const { timeFilteredMembers, timeHorizonLabel } = useManagerMembersDirectoryTimeFilter(members, undefined, {
    timeHorizon,
    customStartDate,
    customEndDate,
  });

  const toggleSort = (field: MemberSortField) => {
    setPage(0);
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const multiFilteredMembers = useMemo(() => timeFilteredMembers.filter((m) => {
    if (activeTab === 'Active Members' && m.status !== 'Active') return false;
    if (activeTab === 'Expired Members' && m.status !== 'Expired') return false;
    if (activeTab === 'Suspended Members' && m.status !== 'Suspended') return false;
    if (debouncedSearchQuery.trim()) {
      const q = debouncedSearchQuery.toLowerCase().trim();
      const matches = m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q) || Boolean(m.phone?.toLowerCase().includes(q)) || Boolean(m.email?.toLowerCase().includes(q)) || Boolean(m.smartId?.toLowerCase().includes(q)) || Boolean(m.seat?.toLowerCase().includes(q));
      if (!matches) return false;
    }
    if (planFilter !== 'all' && m.type !== planFilter) return false;
    if (shiftFilters.length > 0) {
      const memberShiftTokens = splitIndividualFilterTokens([m.shift]).map((s) => s.toLowerCase());
      const wanted = new Set(shiftFilters.map((s) => s.trim().toLowerCase()));
      if (!memberShiftTokens.some((tok) => wanted.has(tok))) return false;
    }
    if (genderFilter !== 'all' && m.gender !== genderFilter) return false;
    if (expiryFilter === '7days' && !isExpiryWithinDays(m.expiryDate, 7)) return false;
    if (expiryFilter === '30days' && !isExpiryWithinDays(m.expiryDate, 30)) return false;
    return true;
  }), [timeFilteredMembers, activeTab, debouncedSearchQuery, planFilter, shiftFilters, genderFilter, expiryFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    planFilter !== 'all' ||
    shiftFilters.length > 0 ||
    genderFilter !== 'all' ||
    expiryFilter !== 'all' ||
    timeHorizon !== 'all' ||
    Boolean(customStartDate) ||
    Boolean(customEndDate) ||
    activeTab !== 'All Members';

  const handleResetFilters = () => {
    setSearchQuery('');
    setPlanFilter('all');
    setShiftFilters([]);
    setGenderFilter('all');
    setExpiryFilter('all');
    setTimeHorizon('all');
    setCustomStartDate('');
    setCustomEndDate('');
    setActiveTab('All Members');
    setPage(0);
  };

  const sortedMembers = useMemo(() => {
    if (!sortField) return multiFilteredMembers;
    return [...multiFilteredMembers].sort((a, b) => {
      const aVal = String(a[sortField] ?? '');
      const bVal = String(b[sortField] ?? '');
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [multiFilteredMembers, sortField, sortDirection]);

  const hasServerJoinFilter = Boolean(joinDateBounds.joinDateFrom || joinDateBounds.joinDateTo);
  const hasClientTimeFilter = !hasServerJoinFilter && (timeHorizon !== 'all' || Boolean(customStartDate) || Boolean(customEndDate));
  const totalRows = hasClientTimeFilter ? sortedMembers.length : Math.max(serverTotal, sortedMembers.length);
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginatedMembers = sortedMembers;
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = totalRows === 0 ? 0 : Math.min(effectivePage * pageSize + paginatedMembers.length, totalRows);

  const {
    selectedIds, selectedMembers, isModalOpen, setIsModalOpen, toggleSelectOne,
    toggleSelectAll, selectAllFiltered, clearSelection, quickWhatsApp,
  } = useManagerMembersDirectoryBulkWhatsApp(members, paginatedMembers, sortedMembers);

  const handleExportCsv = async () => {
    try {
      const expiringWithinDays = expiryFilter === '7days' ? 7 : expiryFilter === '30days' ? 30 : undefined;
      const res = await exportManagerMembersDirectoryReport({
        search: debouncedSearchQuery.trim() || undefined,
        status: activeTab === 'Active Members' ? 'ACTIVE' : activeTab === 'Expired Members' ? 'EXPIRED' : activeTab === 'Suspended Members' ? 'SUSPENDED' : undefined,
        plan: planFilter !== 'all' ? planFilter : undefined,
        shift: shiftFilters.length > 0 ? shiftFilters.join(',') : undefined,
        gender: genderFilter !== 'all' ? genderFilter : undefined,
        expiringWithinDays,
        ...joinDateBounds,
      });
      if (!res.success) {
        const fallback = tErrors(resolveDirectoryErrorKey(res.statusCode, res.errorCode, 'EXPORT_FAILED'));
        const safeMsg = isDirectoryActionable4xx(res.statusCode, res.errorCode) ? resolveSafeApiErrorMessage(res.message, res.statusCode, fallback) : fallback;
        toast.error(safeMsg, { id: 'members-directory-export-error' });
        return;
      }
      triggerDirectoryCsvDownload(res.data.filename, res.data.csv);
      toast[res.data.truncated ? 'warning' : 'success'](
        tManagerUi(res.data.truncated ? 'export_truncated' : 'export_success'),
        { id: res.data.truncated ? 'members-directory-export-truncated' : 'members-directory-export-success' },
      );
    } catch {
      toast.error(tErrors('EXPORT_FAILED'), { id: 'members-directory-export-error' });
    }
  };

  if (isLoading && members.length === 0) {
    return <ManagerMembersDirectoryLoadingState />;
  }

  if (isError && members.length === 0) {
    return (
      <section className="rounded-2xl border border-border bg-card p-6 text-center shadow-card space-y-3" role="alert">
        <h2 className="text-lg font-semibold text-text-primary">{tErrors('GENERIC_TITLE')}</h2>
        <p className="text-sm text-text-secondary">{error || tErrors('LOAD_FAILED')}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {tErrors('RETRY')}
        </button>
      </section>
    );
  }

  return (
    <div
      className="mgr-page-animate relative pb-12 w-full max-w-full min-w-0 overflow-x-hidden"
      data-route-view={_routeQuery.view}
      data-route-id={_routeQuery.id}
    >
      <ManagerMembersDirectoryHeader onExportCsv={handleExportCsv} />

      <ManagerMembersDirectoryTimeHorizonBar
        timeHorizon={timeHorizon}
        onChangeTimeHorizon={(h) => { setTimeHorizon(h); setPage(0); }}
        customStartDate={customStartDate}
        onCustomStartDateChange={(d) => { setCustomStartDate(d); setPage(0); }}
        customEndDate={customEndDate}
        onCustomEndDateChange={(d) => { setCustomEndDate(d); setPage(0); }}
        activeCount={totalRows}
      />

      <ManagerMembersDirectoryKpiSection
        totalMembers={!hasClientTimeFilter && serverSummary ? serverSummary.totalCount : totalRows}
        activeMembers={!hasClientTimeFilter && serverSummary ? serverSummary.activeCount : timeFilteredMembers.filter((m) => m.status === 'Active').length}
        expiredMembers={!hasClientTimeFilter && serverSummary ? serverSummary.expiredCount : timeFilteredMembers.filter((m) => m.status === 'Expired').length}
        suspendedMembers={!hasClientTimeFilter && serverSummary ? serverSummary.suspendedCount : timeFilteredMembers.filter((m) => m.status === 'Suspended').length}
        activeTab={activeTab}
        timeHorizonLabel={timeHorizonLabel}
        subKpisLoadedPageOnly={!(!hasClientTimeFilter && serverSummary) && totalRows > timeFilteredMembers.length}
        onSelectTab={(tab) => { setActiveTab(tab); setPage(0); }}
      />

      {/* ── Main Full-Width Content Card ── */}
      <div className="mgr-card p-3.5 sm:p-5 lg:p-6 min-h-96 w-full max-w-full min-w-0 shadow-card border border-border overflow-x-hidden">
        {/* GRIDS (All, Active, Expired, Suspended) */}
        {['All Members', 'Active Members', 'Expired Members', 'Suspended Members'].includes(activeTab) && (
          <div className="motion-safe:transition-all motion-safe:duration-200 h-full flex flex-col">
            {/* Table and Filter Bar */}
            <ManagerMembersDirectoryTable
              sortedMembers={sortedMembers} paginatedMembers={paginatedMembers} totalRows={totalRows}
              searchQuery={searchQuery} setSearchQuery={(val) => { setSearchQuery(val); setPage(0); }}
              planFilter={planFilter} setPlanFilter={(val) => { setPlanFilter(val); setPage(0); }}
              shiftFilters={shiftFilters} setShiftFilters={(vals) => { setShiftFilters(vals); setPage(0); }}
              genderFilter={genderFilter} setGenderFilter={(val) => { setGenderFilter(val); setPage(0); }}
              expiryFilter={expiryFilter} setExpiryFilter={(val) => { setExpiryFilter(val); setPage(0); }}
              hasActiveFilters={hasActiveFilters} onResetFilters={handleResetFilters}
              sortField={sortField} sortDirection={sortDirection} onToggleSort={toggleSort}
              onSelectMemberProfile={(memberId) => {
                const selected = sortedMembers.find((item) => item.id === memberId);
                setProfileSearch(selected?.smartId?.trim() || memberId);
                setActiveTab('Member Profile');
              }}
              selectedIds={selectedIds} onToggleSelectOne={toggleSelectOne} onToggleSelectAll={toggleSelectAll}
              onOpenBulkWhatsApp={() => setIsModalOpen(true)} bulkWhatsAppLoadedCount={selectedMembers.length > 0 ? selectedMembers.length : sortedMembers.length} onQuickWhatsApp={quickWhatsApp}
              page={page} pageSize={pageSize} pageCount={pageCount} startItem={startItem} endItem={endItem}
              onPageChange={setPage} onPageSizeChange={(newSize) => { setPageSize(newSize); setPage(0); }}
              planOptions={livePlanFilterOptions} shiftOptions={liveShiftFilterOptions}
            />
          </div>
        )}

        {/* MEMBER PROFILE */}
        {activeTab === 'Member Profile' && (
          <ManagerMembersDirectoryProfileSection
            searchValue={profileSearch}
            onSearchChange={setProfileSearch}
            member={profileMember}
            tenantScope={tenantScope}
            onUpdateMember={updateMember}
            onUpdateStatus={updateMemberStatus}
            onGraduateMember={graduateMember}
            initialEdit={editIntent}
            onBack={() => setActiveTab('All Members')}
          />
        )}

        <ManagerMembersDirectorySupportingSections activeTab={activeTab} />
      </div>

      <ManagerMembersDirectoryBulkToolbar
        selectedCount={selectedIds.length} totalFilteredCount={sortedMembers.length}
        onClearSelection={clearSelection} onSelectAllFiltered={selectAllFiltered}
        onOpenBulkWhatsApp={() => setIsModalOpen(true)}
      />
      <ManagerMembersDirectoryBulkWhatsAppModal
        isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}
        members={selectedMembers.length > 0 ? selectedMembers : sortedMembers}
        totalMatchingCount={totalRows} isPageScoped={selectedMembers.length === 0 && totalRows > sortedMembers.length}
        onComplete={() => { setIsModalOpen(false); clearSelection(); }}
      />
    </div>
  );
}

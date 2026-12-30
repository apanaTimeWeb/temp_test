'use client';
// Responsibility: Own the Members Directory route's primary view and its cohesive screen-local child views.

import AdminMembersDirectoryBulkImportModal from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryBulkImportModal';
import AdminMembersDirectoryBulkWhatsAppModal from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryBulkWhatsAppModal';
import AdminMembersDirectoryDataToolsView from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryDataToolsView';
import { AdminMembersDirectoryKpiGrid } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryKpiGrid';
import { AdminMembersDirectoryMemberDetailCard } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryMemberDetailCard';
import AdminMembersDirectoryMemberForm from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryMemberForm';
import AdminMembersMemberTable from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryMemberTable';
import AdminMembersDirectorySecondaryViews from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectorySecondaryViews';
import { ADMIN_MEMBERS_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_directory/constants/admin_members_directory.constants';
import type { AdminMembersDetailTab, AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import type {
  AdminMembersDirectoryDataToolsViewProps,
  AdminMembersDirectoryViewMAINDASHBOARDVIEWSSectionProps,
  AdminMembersDirectoryViewProps,
} from '@/app/frontend_admin/admin_members/members_directory/types/AdminMembersDirectoryComponentTypes';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { ArrowLeft, MessageSquare, RotateCcw, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

const TAB_ICON_COLORS: Record<string, string> = {
  all: 'text-info-text',
  categories: 'text-purple-text',
  departments: 'text-primary-text',
  active: 'text-success-text',
  expired: 'text-danger-text',
  suspended: 'text-warning-text',
  blocked: 'text-danger-text',
  import: 'text-info-text',
  export: 'text-success-text',
  documents: 'text-purple-text',
  plans: 'text-primary-text',
  renewal: 'text-warning-text',
  profile: 'text-info-text',
  attendance: 'text-success-text',
  membership: 'text-purple-text',
  renewalHistory: 'text-warning-text',
  paymentHistory: 'text-success-text',
  lostHistory: 'text-danger-text',
  activityHistory: 'text-primary-text',
};

const VALID_DETAIL_TABS: readonly AdminMembersDetailTab[] = [
  'profile', 'attendance', 'membership', 'renewalHistory', 'paymentHistory', 'lostHistory', 'activityHistory', 'documents',
];

export default function AdminMembersDirectoryView({ model }: AdminMembersDirectoryViewProps) {
  const t = useTranslations('ADMIN_MEMBERS');
  const { activeTab, setActiveTab, viewingMember, setViewingMember, detailTab, setDetailTab, mainNav, detailNav, dummyMembers, demoRenewals } = model;

  return (
    <div className="w-full space-y-6 text-text-primary">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          {viewingMember && (
            <button
              type="button"
              data-testid="admin_members-AdminMembersDirectoryView-control-001"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              aria-label={t('BACK_TO_LIST')}
              title={t('BACK_TO_LIST')}
              onClick={() => setViewingMember(null)}
            >
              <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                {viewingMember ? t('MEMBER_DETAIL_TITLE', { name: viewingMember.name }) : t('PAGE_TITLE')}
              </h1>
              {!viewingMember && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                  <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                  {typeof t.has === 'function' && t.has('LIVE_DIRECTORY_BADGE' as Parameters<typeof t.has>[0])
                    ? t('LIVE_DIRECTORY_BADGE' as Parameters<typeof t>[0])
                    : 'Live Directory'}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-text-secondary">
              {viewingMember
                ? t('MEMBER_DETAIL_SUMMARY', {
                    id: viewingMember.memberCode ?? viewingMember.id,
                    status: t(
                      viewingMember.status === 'Active' ? 'STATUS_ACTIVE'
                        : viewingMember.status === 'Expired' ? 'STATUS_EXPIRED'
                        : viewingMember.status === 'Suspended' ? 'STATUS_SUSPENDED'
                        : viewingMember.status === 'Blocked' ? 'STATUS_BLOCKED'
                        : 'STATUS_UNKNOWN',
                    ),
                  })
                : t('PAGE_SUBTITLE')}
            </p>
          </div>
        </div>
      </div>

      {!viewingMember && <AdminMembersDirectoryKpiGrid dummyMembers={dummyMembers} demoRenewals={demoRenewals} />}

      <div className="rounded-2xl border border-border bg-card p-1.5 flex gap-1.5 overflow-x-auto whitespace-nowrap shadow-card">
        {!viewingMember ? (
          mainNav.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                type="button"
                data-testid={`admin_members-AdminMembersDirectoryView-main-tab-${item.id}`}
                key={item.id}
                aria-current={isActive ? 'page' : undefined}
                aria-pressed={isActive}
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
                  isActive ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                <item.icon size={16} aria-hidden="true" className={`${isActive ? 'text-on-primary' : (TAB_ICON_COLORS[item.id] || 'text-primary-text')} shrink-0`} />
                <span>{t(item.labelKey)}</span>
              </button>
            );
          })
        ) : (
          detailNav.map((item) => {
            const isActive = detailTab === item.id;
            return (
              <button
                type="button"
                data-testid={`admin_members-AdminMembersDirectoryView-detail-tab-${item.id}`}
                key={item.id}
                aria-current={isActive ? 'page' : undefined}
                aria-pressed={isActive}
                onClick={() => setDetailTab(item.id)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
                  isActive ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                <item.icon size={16} aria-hidden="true" className={`${isActive ? 'text-on-primary' : (TAB_ICON_COLORS[item.id] || 'text-primary-text')} shrink-0`} />
                <span>{t(item.labelKey)}</span>
              </button>
            );
          })
        )}
      </div>

      <AdminMembersDirectoryViewMAINDASHBOARDVIEWSSection model={model} />
    </div>
  );
}

export function AdminMembersDirectoryViewMAINDASHBOARDVIEWSSection({ model }: AdminMembersDirectoryViewMAINDASHBOARDVIEWSSectionProps) {
  const t = useTranslations('ADMIN_MEMBERS');
  const { activeTab, setActiveTab, viewingMember, dummyMembers, handleAction, openMemberDetails, handleBulkAddMembers } = model;
  const { selectedBranch, isAllBranches } = useAdminBranch();
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [tableFilteredIds, setTableFilteredIds] = useState<readonly string[] | null>(null);
  const [isBulkWhatsAppOpen, setIsBulkWhatsAppOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<AdminMembersMember | null>(null);

  const branchFilteredMembers = useMemo(() => {
    if (isAllBranches || !selectedBranch) return dummyMembers;
    const branchIdTarget = selectedBranch.id;
    const branchNameLower = selectedBranch.name.toLowerCase().trim();
    return dummyMembers.filter((m) =>
      (m.branchId && m.branchId === branchIdTarget) ||
      (m.branch ? m.branch.toLowerCase().trim() === branchNameLower || m.branch.toLowerCase().includes(branchNameLower) : false),
    );
  }, [isAllBranches, selectedBranch, dummyMembers]);

  const memberListConfig = {
    all: { titleKey: 'NAV_ALL_MEMBERS', filterStatus: undefined },
    active: { titleKey: 'NAV_ACTIVE', filterStatus: ADMIN_MEMBERS_STATUS_VALUES[0] },
    expired: { titleKey: 'NAV_EXPIRED', filterStatus: ADMIN_MEMBERS_STATUS_VALUES[1] },
    suspended: { titleKey: 'NAV_SUSPENDED', filterStatus: ADMIN_MEMBERS_STATUS_VALUES[2] },
    blocked: { titleKey: 'NAV_BLOCKED', filterStatus: ADMIN_MEMBERS_STATUS_VALUES[3] },
  }[activeTab as 'all' | 'active' | 'expired' | 'suspended' | 'blocked'];

  const tabFilteredMembers = useMemo(() => (memberListConfig?.filterStatus ? branchFilteredMembers.filter((m) => m.status === memberListConfig.filterStatus) : branchFilteredMembers), [branchFilteredMembers, memberListConfig?.filterStatus]);
  const activeFilteredMembers = useMemo(() => (!tableFilteredIds ? tabFilteredMembers : tabFilteredMembers.filter((m) => tableFilteredIds.includes(m.id))), [tabFilteredMembers, tableFilteredIds]);
  const bulkWhatsAppTargets = useMemo(() => (selectedMemberIds.length === 0 ? activeFilteredMembers : activeFilteredMembers.filter((m) => selectedMemberIds.includes(m.id))), [activeFilteredMembers, selectedMemberIds]);
  const availablePlans = useMemo(() => Array.from(new Set([...(model.memberOptions?.plans ?? []).map((p) => p.name), ...branchFilteredMembers.map((m) => m.plan)].filter((v): v is string => Boolean(v && v !== '—')))), [model.memberOptions?.plans, branchFilteredMembers]);
  const availableShifts = useMemo(() => Array.from(new Set([...(model.memberOptions?.shifts ?? []).map((s) => s.name), ...branchFilteredMembers.map((m) => m.shift)].filter((v): v is string => Boolean(v && v !== '—')))), [model.memberOptions?.shifts, branchFilteredMembers]);
  const availableSeats = useMemo(() => Array.from(new Set((model.memberOptions?.seats ?? []).map((s) => s.seatCode).filter(Boolean))), [model.memberOptions?.seats]);

  const toggleSelectOne = (id: string) => {
    setSelectedMemberIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const toggleSelectAll = () => {
    const visibleIds = activeFilteredMembers.map((m) => m.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedMemberIds.includes(id));
    setSelectedMemberIds(allSelected ? [] : visibleIds);
  };

  return (
    <div className="space-y-6">
      {!viewingMember && memberListConfig && (
        <section className="rounded-2xl border border-border bg-card p-5 md:p-6 shadow-card space-y-4" aria-labelledby="admin-members-list-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="admin-members-list-title" className="text-base sm:text-lg font-bold text-text-primary tracking-tight">{t(memberListConfig.titleKey)}</h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <button type="button" onClick={() => setIsBulkImportOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3.5 py-2 text-xs font-semibold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card" title={t('BULK_IMPORT_CSV_TITLE')}>
                <Upload size={14} aria-hidden="true" /> {t('BULK_IMPORT_CSV')}
              </button>
              <button type="button" onClick={() => setIsBulkWhatsAppOpen(true)} disabled={bulkWhatsAppTargets.length === 0} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity disabled:opacity-40 shadow-card">
                <MessageSquare size={14} aria-hidden="true" /> {t('BULK_WHATSAPP_COUNT', { count: bulkWhatsAppTargets.length })}
              </button>
              <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-warning bg-warning-bg px-3.5 py-2 text-xs font-semibold text-warning-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card" onClick={() => setActiveTab('renewal')}>
                <RotateCcw size={15} aria-hidden="true" /> <span>{t('NAV_RENEWAL')}</span>
              </button>
            </div>
          </div>

          {model.membersQuery?.isError && (
            <div
              role="alert"
              data-testid="admin_members-members_directory-load-error"
              className="rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text flex flex-wrap items-center justify-between gap-3"
            >
              <span>{model.membersQuery.error instanceof Error && model.membersQuery.error.message ? model.membersQuery.error.message : t('ROUTE_ERROR_TITLE')}</span>
              <button
                type="button"
                data-testid="admin_members-members_directory-retry-btn"
                onClick={() => void model.membersQuery?.refetch?.()}
                className="min-h-11 rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {t('ROUTE_ERROR_RETRY')}
              </button>
            </div>
          )}

          {!model.membersQuery?.isError && (
          <AdminMembersMemberTable
            members={branchFilteredMembers}
            filterStatus={memberListConfig.filterStatus}
            onSelectMember={openMemberDetails}
            onAction={handleAction}
            onDeleteMember={setMemberToDelete}
            canMutate={true}
            selectedIds={selectedMemberIds}
            onToggleSelectOne={toggleSelectOne}
            onToggleSelectAll={toggleSelectAll}
            onFilteredIdsChange={setTableFilteredIds}
          />
          )}
        </section>
      )}

      <AdminMembersDirectoryBulkImportModal isOpen={isBulkImportOpen} onClose={() => setIsBulkImportOpen(false)} onImport={(newMembers) => handleBulkAddMembers(newMembers)} defaultBranch={selectedBranch?.name || ''} availablePlans={availablePlans} availableShifts={availableShifts} availableSeats={availableSeats} />

      <AdminMembersDirectoryBulkWhatsAppModal isOpen={isBulkWhatsAppOpen} onClose={() => setIsBulkWhatsAppOpen(false)} members={bulkWhatsAppTargets} />

      <Dialog open={Boolean(memberToDelete)} onOpenChange={(open) => { if (!open) setMemberToDelete(null); }}>
        <DialogContent className="space-y-4">
          <DialogTitle>Delete Member Record</DialogTitle>
          <DialogDescription>
            {memberToDelete ? `Permanently deactivate and remove ${memberToDelete.name} from the directory?` : ''}
          </DialogDescription>
          <DialogFooter>
            <button type="button" onClick={() => setMemberToDelete(null)} className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary">Cancel</button>
            <button
              type="button"
              disabled={model.isDeleting}
              onClick={async () => {
                if (!memberToDelete) return;
                await model.handleDeleteMember(memberToDelete.id);
                setMemberToDelete(null);
              }}
              className="min-h-11 rounded-md bg-danger px-4 py-2 text-sm font-semibold text-on-danger disabled:opacity-50"
            >
              {model.isDeleting ? 'Deleting...' : 'Delete Member'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminMembersDirectoryMemberForm model={model} />
      <AdminMembersDirectorySecondaryViews model={model} />
      {!viewingMember && activeTab === 'export' && <AdminMembersDirectoryDataToolsView key={activeTab} mode="export" members={branchFilteredMembers} />}
      {!viewingMember && activeTab === 'documents' && <AdminMembersDirectoryDataToolsView key={activeTab} mode="documents" members={branchFilteredMembers} />}

      {model.viewingMember && (
        <AdminMembersDirectoryMemberDetailCard
          key={model.viewingMember.id}
          member={model.viewingMember}
          detailTab={model.detailTab}
          onSelectTab={(tab) => {
            const matched = VALID_DETAIL_TABS.find((candidate) => candidate === tab);
            if (matched) model.setDetailTab(matched);
          }}
        />
      )}
    </div>
  );
}

export { AdminMembersDirectoryDataToolsView };
export type { AdminMembersDirectoryDataToolsViewProps, AdminMembersDirectoryViewMAINDASHBOARDVIEWSSectionProps, AdminMembersDirectoryViewProps };

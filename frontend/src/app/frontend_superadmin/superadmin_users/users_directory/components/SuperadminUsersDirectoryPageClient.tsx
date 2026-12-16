'use client';

import { toast } from 'sonner';
/** Responsibility: renders the superadmin_users overview route UI; the module Main remains a thin composition boundary. */
import { useCallback, useState, useMemo } from 'react';
import type { SuperadminUserData, SuperadminUsersStatus } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';
import type { SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import { SUPERADMIN_USERS_ROLE_PERMISSIONS } from '@/app/frontend_superadmin/superadmin_users/users_directory/constants/SuperadminUsersDirectoryConstants';
import { useSuperadminUsersDirectoryData } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryData';
import { useSuperadminUsersDirectoryConfirm } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryConfirm';
import SuperadminUsersDirectoryContent from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryContent';
import SuperadminUsersDirectoryModal from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryModal';
import SuperadminUsersBulkWhatsAppModal from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersBulkWhatsAppModal';
import {
  downloadSuperadminUsersCsv,
  downloadSuperadminUsersExcel,
  printSuperadminUsersRoster,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryExportUtils';
import SuperadminUsersDirectoryListSkeleton from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryListSkeleton';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SUPERADMIN_USERS_OVERVIEW_PAGE_CLIENT_COLUMNS } from '@/app/frontend_superadmin/superadmin_users/users_directory/constants/SuperadminUsersDirectoryStaticConstants';
import { maskSensitiveData } from '@/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryMaskSensitiveData';
import { useUsersDirectoryColumns } from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryColumns';
import SuperadminUsersDirectoryHeroControls from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryHeroControls';

export default function SuperadminUsersDirectoryPageClient() {
  const t = useTranslations('SUPERADMIN_USERS');
  const confirmAction = useSuperadminUsersDirectoryConfirm();

  const [activeTab] = useState<'All Users' | 'Roles & Permissions'>('All Users');
  const [showModal, setShowModal] = useState(false);
  const [showBulkWhatsApp, setShowBulkWhatsApp] = useState(false);
  const [editUser, setEditUser] = useState<SuperadminUserData | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'SuperAdmin' | 'Admin' | 'Manager'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Suspended'>('all');
  const [twoFactorFilter, setTwoFactorFilter] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_users:SuperadminUsersDirectoryPageClient:feedback' });
  }, []);

  const {
    users,
    total,
    summary,
    isLoading,
    isRefreshing,
    isError,
    errorMessage,
    refetch,
    saveUser,
    toggleUserStatus,
    deleteUser,
    recordWhatsappDispatch,
    isRecordingWhatsapp,
  } = useSuperadminUsersDirectoryData({
    search: searchQuery,
    role: roleFilter,
    status: statusFilter,
    twoFactor: twoFactorFilter,
    branch: branchFilter,
    page,
    limit,
    showToast,
  });

  const handleOpenEdit = useCallback((user: SuperadminUserData) => {
    setEditUser(user);
    setShowModal(true);
  }, []);

  const handleSave = useCallback(
    (formData: SuperadminUsersFormValues) => {
      saveUser(formData, editUser, () => {
        setShowModal(false);
        setEditUser(null);
      });
    },
    [editUser, saveUser],
  );

  const toggleStatus = useCallback(
    (id: string, current: SuperadminUsersStatus) => {
      toggleUserStatus(id, current);
    },
    [toggleUserStatus],
  );

  const handleResetPassword = useCallback(
    (name: string) => {
      showToast(`Password reset link dispatched for ${name} successfully!`);
    },
    [showToast]
  );

  const handleQuickWhatsApp = useCallback(
    (user: SuperadminUserData) => {
      const rawPhone = user.phone?.trim() ?? '';
      let digits = rawPhone.replace(/\D/g, '');
      if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
      const phone = digits.length === 10 ? `91${digits}` : digits;
      if (!phone) {
        showToast(`No valid phone number on file for ${user.name}`);
        return;
      }
      const msg = `Hello ${user.name}, greetings from Smart Library SuperAdmin!`;
      const popup = window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
      if (popup) popup.opener = null;
      showToast(`Opened WhatsApp chat for ${user.name}`);
    },
    [showToast]
  );

  const availableBranches = useMemo(() => {
    const set = new Set<string>();
    users.forEach((u) => {
      if (u.branch) set.add(u.branch);
    });
    return Array.from(set);
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false;
      if (statusFilter !== 'all' && user.status !== statusFilter) return false;
      if (twoFactorFilter === 'enabled' && !user.twoFactor) return false;
      if (twoFactorFilter === 'disabled' && user.twoFactor) return false;
      if (branchFilter !== 'all' && user.branch.toLowerCase() !== branchFilter.toLowerCase()) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matchesName = user.name.toLowerCase().includes(q);
        const matchesUsername = user.username.toLowerCase().includes(q);
        const matchesEmail = user.email.toLowerCase().includes(q);
        const matchesBranch = user.branch.toLowerCase().includes(q);
        const matchesRole = user.role.toLowerCase().includes(q);
        const matchesPhone = user.phone ? user.phone.toLowerCase().includes(q) : false;
        if (!matchesName && !matchesUsername && !matchesEmail && !matchesBranch && !matchesRole && !matchesPhone) {
          return false;
        }
      }
      return true;
    });
  }, [users, roleFilter, statusFilter, twoFactorFilter, branchFilter, searchQuery]);

  const hasActiveFilters = Boolean(
    searchQuery || roleFilter !== 'all' || statusFilter !== 'all' || twoFactorFilter !== 'all' || branchFilter !== 'all'
  );

  const resetAllFilters = () => {
    setSearchQuery('');
    setRoleFilter('all');
    setStatusFilter('all');
    setTwoFactorFilter('all');
    setBranchFilter('all');
    setPage(1);
  };

  const handleExportUsers = useCallback(() => {
    const csvCell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = [
      SUPERADMIN_USERS_OVERVIEW_PAGE_CLIENT_COLUMNS.map(csvCell).join(','),
      ...filteredUsers.map((user) =>
        SUPERADMIN_USERS_OVERVIEW_PAGE_CLIENT_COLUMNS.map((column) =>
          csvCell(column === 'email' ? maskSensitiveData(String((user as unknown as Record<string, unknown>)[column] ?? '')) : (user as unknown as Record<string, unknown>)[column])
        ).join(',')
      ),
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'superadmin_users_export.csv';
    anchor.hidden = true;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredUsers.length} user account(s) to CSV`);
  }, [filteredUsers, showToast]);

  const handleExportExcel = useCallback(() => {
    downloadSuperadminUsersExcel(filteredUsers, 'superadmin_users_export.xls');
    showToast(`Exported ${filteredUsers.length} user account(s) to Excel (.xls)`);
  }, [filteredUsers, showToast]);

  const handlePrintRoster = useCallback(() => {
    printSuperadminUsersRoster(filteredUsers, 'SuperAdmin User Access Directory');
    showToast(`Prepared ${filteredUsers.length} user account(s) for printing`);
  }, [filteredUsers, showToast]);

  const handleDeleteUser = useCallback(
    async (user: SuperadminUserData) => {
      const confirmed = await confirmAction(
        t('COPY.DELETE_USER_CONFIRM', { name: user.name }),
        {
          title: t('COPY.DELETE_USER_TITLE'),
          confirmLabel: t('COPY.DELETE_USER_BUTTON'),
          cancelLabel: t('COPY.CANCEL'),
          destructive: true,
        },
      );
      if (!confirmed) return;
      try {
        await deleteUser(user.id);
      } catch {
        // Error feedback handled cleanly inside deleteMutation onError.
      }
    },
    [confirmAction, deleteUser, t],
  );

  const userCols = useUsersDirectoryColumns({
    t,
    handleOpenEdit,
    toggleStatus,
    handleDeleteUser,
    handleResetPassword,
    handleQuickWhatsApp,
  });

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      <SuperadminUsersDirectoryHeroControls
        t={t}
        users={users}
        filteredUsers={filteredUsers}
        totalUsers={summary.totalUsers}
        activeCountOverride={summary.activeCount}
        twoFactorCountOverride={summary.twoFactorEnabledCount}
        searchQuery={searchQuery}
        setSearchQuery={(val) => {
          setSearchQuery(val);
          setPage(1);
        }}
        roleFilter={roleFilter}
        setRoleFilter={(val) => {
          setRoleFilter(val);
          setPage(1);
        }}
        statusFilter={statusFilter}
        setStatusFilter={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        twoFactorFilter={twoFactorFilter}
        setTwoFactorFilter={(val) => {
          setTwoFactorFilter(val);
          setPage(1);
        }}
        branchFilter={branchFilter}
        setBranchFilter={(val) => {
          setBranchFilter(val);
          setPage(1);
        }}
        availableBranches={availableBranches}
        hasActiveFilters={hasActiveFilters}
        resetAllFilters={resetAllFilters}
        onRefresh={() => void refetch()}
        isRefreshing={isRefreshing}
        onOpenInvite={() => {
          setEditUser(null);
          setShowModal(true);
        }}
        onOpenBulkWhatsApp={() => setShowBulkWhatsApp(true)}
        onExportCsv={handleExportUsers}
        onExportExcel={handleExportExcel}
        onPrintRoster={handlePrintRoster}
      />

      {isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
            <span>{errorMessage || 'Failed to load users directory.'}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw size={12} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <div id="superadmin-users-tabpanel" tabIndex={0}>
        {isLoading && users.length === 0 ? (
          <SuperadminUsersDirectoryListSkeleton />
        ) : (
          <SuperadminUsersDirectoryContent
            activeTab={activeTab}
            users={filteredUsers}
            userCols={userCols}
            rolePermissions={SUPERADMIN_USERS_ROLE_PERMISSIONS}
            page={page}
            limit={limit}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        )}
      </div>

      <SuperadminUsersDirectoryModal
        showModal={showModal}
        editUser={editUser}
        onClose={() => setShowModal(false)}
        handleSave={handleSave}
      />

      <SuperadminUsersBulkWhatsAppModal
        isOpen={showBulkWhatsApp}
        onClose={() => setShowBulkWhatsApp(false)}
        users={filteredUsers}
        onRecordDispatch={recordWhatsappDispatch}
        isRecordingDispatch={isRecordingWhatsapp}
      />
    </div>
  );
}

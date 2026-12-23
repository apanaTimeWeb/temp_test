'use client';

import { toast } from 'sonner';
/** Responsibility: renders the superadmin_users directory route UI; delegates state and API to hooks. */
import { useCallback, useState, useMemo } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminUserData, SuperadminUsersStatus } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';
import type { SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import { useSuperadminUsersDirectoryData } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryData';
import { useSuperadminUsersDirectoryConfirm } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryConfirm';
import SuperadminUsersDirectoryContent from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryContent';
import SuperadminUsersDirectoryModal from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryModal';
import SuperadminUsersDirectorySecurityModal from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectorySecurityModal';
import SuperadminUsersBulkWhatsAppModal from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersBulkWhatsAppModal';
import { forcePasswordResetDirectoryUser } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory_security.api';
import SuperadminUsersDirectoryListSkeleton from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryListSkeleton';
import SuperadminUsersDirectorySectionBoundary from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectorySectionBoundary';
import { useUsersDirectoryColumns } from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryColumns';
import SuperadminUsersDirectoryHeroControls from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryHeroControls';
import { downloadSuperadminUsersCsv, downloadSuperadminUsersExcel } from '@/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryExportUtils';
import { printSuperadminUsersRoster } from '@/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryPrintUtils';

export default function SuperadminUsersDirectoryPageClient() {
  const t = useTranslations('SUPERADMIN_USERS');
  const confirmAction = useSuperadminUsersDirectoryConfirm();
  const [showModal, setShowModal] = useState(false);
  const [showBulkWhatsApp, setShowBulkWhatsApp] = useState(false);
  const [editUser, setEditUser] = useState<SuperadminUserData | null>(null);
  const [securityUser, setSecurityUser] = useState<SuperadminUserData | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'SuperAdmin' | 'Admin' | 'Manager'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Locked' | 'Suspended'>('all');
  const [twoFactorFilter, setTwoFactorFilter] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_users:SuperadminUsersDirectoryPageClient:feedback' });
  }, []);

  const {
    users, total, summary, isLoading, isRefreshing, isError, errorMessage,
    refetch, saveUser, toggleUserStatus, deleteUser, recordWhatsappDispatch, isRecordingWhatsapp,
  } = useSuperadminUsersDirectoryData({
    search: searchQuery, role: roleFilter, status: statusFilter,
    twoFactor: twoFactorFilter, branch: branchFilter, page, limit, showToast,
  });

  const handleOpenEdit = useCallback((user: SuperadminUserData) => { setEditUser(user); setShowModal(true); }, []);
  const handleSave = useCallback((formData: SuperadminUsersFormValues) => {
    saveUser(formData, editUser, () => { setShowModal(false); setEditUser(null); });
  }, [editUser, saveUser]);
  const toggleStatus = useCallback((id: string, current: SuperadminUsersStatus) => { toggleUserStatus(id, current); }, [toggleUserStatus]);
  const handleResetPassword = useCallback(async (user: SuperadminUserData) => {
    const confirmed = await confirmAction(
      `Mark "${user.name}" (${user.email}) for mandatory password reset on next login? Email delivery is not configured.`,
      { title: 'Require Password Reset', confirmLabel: 'Require Reset', cancelLabel: t('COPY.CANCEL') },
    );
    if (!confirmed) return;
    try {
      const res = await forcePasswordResetDirectoryUser(user.id);
      showToast(res.message);
      void refetch();
    } catch {
      toast.error('Failed to mark account for password reset.', { id: 'superadmin:superadmin_users:users_directory:reset_pwd_err' });
    }
  }, [confirmAction, refetch, showToast, t]);

  const handleQuickWhatsApp = useCallback((user: SuperadminUserData) => {
    let digits = (user.phone?.trim() ?? '').replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    const phone = digits.length === 10 ? `91${digits}` : digits;
    if (!phone) { showToast(`No valid phone number on file for ${user.name}`); return; }
    const msg = `Hello ${user.name}, greetings from Smart Library SuperAdmin!`;
    const popup = window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    showToast(`Opened WhatsApp chat for ${user.name}`);
  }, [showToast]);

  const availableBranches = useMemo(
    () => Array.from(new Set(users.map((u) => u.branch).filter(Boolean))),
    [users],
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false;
      if (statusFilter !== 'all' && user.status !== statusFilter) return false;
      if (twoFactorFilter === 'enabled' && !user.twoFactor) return false;
      if (twoFactorFilter === 'disabled' && user.twoFactor) return false;
      if (branchFilter !== 'all' && user.branch.toLowerCase() !== branchFilter.toLowerCase()) return false;
      if (!q) return true;
      return (
        user.name.toLowerCase().includes(q) || user.username.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) || user.branch.toLowerCase().includes(q) ||
        user.role.toLowerCase().includes(q) || Boolean(user.phone?.toLowerCase().includes(q))
      );
    });
  }, [users, roleFilter, statusFilter, twoFactorFilter, branchFilter, searchQuery]);

  const hasActiveFilters = Boolean(searchQuery || roleFilter !== 'all' || statusFilter !== 'all' || twoFactorFilter !== 'all' || branchFilter !== 'all');
  const resetAllFilters = () => { setSearchQuery(''); setRoleFilter('all'); setStatusFilter('all'); setTwoFactorFilter('all'); setBranchFilter('all'); setPage(1); };

  const handleExportUsers = useCallback(() => {
    downloadSuperadminUsersCsv(filteredUsers, 'superadmin_users_export.csv');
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

  const handleDeleteUser = useCallback(async (user: SuperadminUserData) => {
    const confirmed = await confirmAction(t('COPY.DELETE_USER_CONFIRM', { name: user.name }), {
      title: t('COPY.DELETE_USER_TITLE'), confirmLabel: t('COPY.DELETE_USER_BUTTON'), cancelLabel: t('COPY.CANCEL'), destructive: true,
    });
    if (!confirmed) return;
    try { await deleteUser(user.id); } catch { /* surfaced via mutation onError */ }
  }, [confirmAction, deleteUser, t]);

  const userCols = useUsersDirectoryColumns({
    t, handleOpenEdit, toggleStatus, handleDeleteUser, handleResetPassword, handleOpenSecurity: setSecurityUser, handleQuickWhatsApp,
  });

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      <SuperadminUsersDirectorySectionBoundary sectionName="hero_controls">
        <SuperadminUsersDirectoryHeroControls
          t={t} users={users} filteredUsers={filteredUsers}
          totalUsers={summary.totalUsers} activeCountOverride={summary.activeCount}
          twoFactorCountOverride={summary.twoFactorEnabledCount}
          searchQuery={searchQuery} setSearchQuery={(val) => { setSearchQuery(val); setPage(1); }}
          roleFilter={roleFilter} setRoleFilter={(val) => { setRoleFilter(val); setPage(1); }}
          statusFilter={statusFilter} setStatusFilter={(val) => { setStatusFilter(val); setPage(1); }}
          twoFactorFilter={twoFactorFilter} setTwoFactorFilter={(val) => { setTwoFactorFilter(val); setPage(1); }}
          branchFilter={branchFilter} setBranchFilter={(val) => { setBranchFilter(val); setPage(1); }}
          availableBranches={availableBranches} hasActiveFilters={hasActiveFilters} resetAllFilters={resetAllFilters}
          onRefresh={() => void refetch()} isRefreshing={isRefreshing}
          onOpenInvite={() => { setEditUser(null); setShowModal(true); }}
          onOpenBulkWhatsApp={() => setShowBulkWhatsApp(true)}
          onExportCsv={handleExportUsers} onExportExcel={handleExportExcel} onPrintRoster={handlePrintRoster}
        />
      </SuperadminUsersDirectorySectionBoundary>

      {isError && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
            <span>Failed to load users directory.</span>
          </div>
          <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger-border bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer">
            <RefreshCw size={12} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <SuperadminUsersDirectorySectionBoundary sectionName="directory_table">
        <div id="superadmin-users-tabpanel" tabIndex={0}>
          {isLoading && users.length === 0 ? (
            <SuperadminUsersDirectoryListSkeleton />
          ) : (
            <SuperadminUsersDirectoryContent
              users={filteredUsers} userCols={userCols}
              page={page} limit={limit} total={total}
              onPageChange={setPage}
              onPageSizeChange={(nextLimit) => { setLimit(nextLimit); setPage(1); }}
            />
          )}
        </div>
      </SuperadminUsersDirectorySectionBoundary>

      <SuperadminUsersDirectoryModal showModal={showModal} editUser={editUser} onClose={() => setShowModal(false)} handleSave={handleSave} />
      {securityUser && <SuperadminUsersDirectorySecurityModal user={securityUser} onClose={() => setSecurityUser(null)} />}
      <SuperadminUsersBulkWhatsAppModal isOpen={showBulkWhatsApp} onClose={() => setShowBulkWhatsApp(false)} users={filteredUsers} onRecordDispatch={recordWhatsappDispatch} isRecordingDispatch={isRecordingWhatsapp} />
    </div>
  );
}

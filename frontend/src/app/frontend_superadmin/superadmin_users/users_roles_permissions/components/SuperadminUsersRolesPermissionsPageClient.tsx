'use client';
// RESPONSIBILITY: Master coordinator for Role & Permission Management (Module 04) adhering to WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1 (< 300 lines).
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useSuperadminRolesPermissions } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/hooks/useSuperadminRolesPermissions';
import SuperadminRolesOverviewHeader from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminRolesOverviewHeader';
import SuperadminRolesKpiCards from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminRolesKpiCards';
import SuperadminRolesListTable from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminRolesListTable';
import SuperadminUserSecurityAccountsTable from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminUserSecurityAccountsTable';
import SuperadminRolePermissionEditorModal from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminRolePermissionEditorModal';
import SuperadminRoleCreateModal from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminRoleCreateModal';
import SuperadminUserSecurityAuditModal from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminUserSecurityAuditModal';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import SuperadminUsersRolesPermissionsListSkeleton from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminUsersRolesPermissionsListSkeleton';
import SuperadminUsersRolesSectionBoundary from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminUsersRolesSectionBoundary';
import type { RoleDefinition, UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';

export default function SuperadminUsersRolesPermissionsPageClient({
  initialTab = 'roles_matrix',
}: {
  initialTab?: 'roles_matrix' | 'user_security';
} = {}) {
  const {
    roles,
    filteredRoles,
    rolesPage,
    setRolesPage,
    rolesPageSize,
    setRolesPageSize,
    totalRolesCount,
    rolesSummary,
    isLoading,
    isFetching,
    isError,
    errorMessage,
    refetch,
    userAccounts,
    userAccountsSearch,
    setUserAccountsSearch,
    userAccountsStatus,
    setUserAccountsStatus,
    userAccountsPage,
    setUserAccountsPage,
    userAccountsPageSize,
    setUserAccountsPageSize,
    totalUserAccounts,
    userAccountsSummary,
    roleCategoryFilter,
    setRoleCategoryFilter,
    searchQuery,
    setSearchQuery,
    createRole,
    updateRolePermissions,
    deleteCustomRole,
    toggleAccountLock,
    triggerPasswordReset,
    resetMfa,
    revokeSession,
    revokeAllSessions,
    grantTemporaryPermission,
  } = useSuperadminRolesPermissions();

  const [activeTab, setActiveTab] = useState<'roles_matrix' | 'user_security'>(initialTab);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam === 'user_security' || tabParam === 'security') {
        setActiveTab('user_security');
      } else if (tabParam === 'roles_matrix') {
        setActiveTab('roles_matrix');
      }
    }
  }, []);

  const [editingRole, setEditingRole] = useState<RoleDefinition | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [cloneTemplateId, setCloneTemplateId] = useState<string | undefined>(undefined);
  const [roleToDelete, setRoleToDelete] = useState<string | null>(null);
  const [selectedSecurityUser, setSelectedSecurityUser] = useState<UserSecurityAccount | null>(null);

  const showToast = (msg: string) => {
    toast.success(msg, { id: 'superadmin:users_roles_permissions:feedback' });
  };

  const handleDuplicate = (role: RoleDefinition) => {
    setCloneTemplateId(role.id);
    setIsCreateModalOpen(true);
  };

  const handleDeleteRole = (roleId: string) => {
    setRoleToDelete(roleId);
  };

  const handleConfirmDelete = () => {
    if (!roleToDelete) return;
    const res = deleteCustomRole(roleToDelete);
    if (res.success) {
      showToast('Custom role deleted successfully.');
    } else {
      showToast(res.error || 'Failed to delete role');
    }
    setRoleToDelete(null);
  };

  const activeSecurityUser = selectedSecurityUser
    ? userAccounts.find((u) => u.id === selectedSecurityUser.id) || selectedSecurityUser
    : null;

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      <SuperadminRolesOverviewHeader
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onCreateRole={() => {
          setCloneTemplateId(undefined);
          setIsCreateModalOpen(true);
        }}
        totalRolesCount={rolesSummary?.totalRoles ?? totalRolesCount}
        totalUsersCount={userAccountsSummary?.totalAccounts ?? totalUserAccounts}
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
      />

      <SuperadminRolesKpiCards
        roles={roles}
        userAccounts={userAccounts}
        rolesSummary={rolesSummary}
        usersSummary={userAccountsSummary}
      />

      {isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
            <span>Failed to load roles and permissions.</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger-border bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw size={12} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <SuperadminUsersRolesSectionBoundary sectionName="active_tab">
      {isLoading && roles.length === 0 ? (
        <SuperadminUsersRolesPermissionsListSkeleton />
      ) : activeTab === 'roles_matrix' ? (
        <SuperadminRolesListTable
          roles={filteredRoles}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          categoryFilter={roleCategoryFilter}
          setCategoryFilter={setRoleCategoryFilter}
          onEditPermissions={(role) => setEditingRole(role)}
          onDuplicateRole={handleDuplicate}
          onDeleteRole={handleDeleteRole}
          page={rolesPage}
          pageSize={rolesPageSize}
          totalItems={totalRolesCount}
          onPageChange={setRolesPage}
          onPageSizeChange={setRolesPageSize}
        />
      ) : (
        <SuperadminUserSecurityAccountsTable
          users={userAccounts}
          onOpenSecurityModal={(u) => setSelectedSecurityUser(u)}
          onToggleLock={(uid) => {
            toggleAccountLock(uid);
            showToast('Account lock state updated.');
          }}
          onTriggerPasswordReset={(uid) => {
            const msg = triggerPasswordReset(uid);
            showToast(msg);
          }}
          searchQuery={userAccountsSearch}
          onSearchChange={setUserAccountsSearch}
          statusFilter={userAccountsStatus}
          onStatusFilterChange={setUserAccountsStatus}
          page={userAccountsPage}
          pageSize={userAccountsPageSize}
          totalItems={totalUserAccounts}
          onPageChange={setUserAccountsPage}
          onPageSizeChange={setUserAccountsPageSize}
        />
      )}
      </SuperadminUsersRolesSectionBoundary>

      {editingRole && (
        <SuperadminRolePermissionEditorModal
          role={editingRole}
          onClose={() => setEditingRole(null)}
          onSave={(roleId, updatedMatrix) => {
            updateRolePermissions(roleId, updatedMatrix);
            setEditingRole(null);
            showToast(`Permissions updated for role "${editingRole.name}"!`);
          }}
        />
      )}

      <SuperadminRoleCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        existingRoles={roles}
        preselectedTemplateId={cloneTemplateId}
        onSubmit={(data) => {
          const res = createRole(data);
          if (res.success) {
            setIsCreateModalOpen(false);
            showToast(`New role "${data.name}" created successfully!`);
          }
          return res;
        }}
      />

      {activeSecurityUser && (
        <SuperadminUserSecurityAuditModal
          user={activeSecurityUser}
          onClose={() => setSelectedSecurityUser(null)}
          onToggleLock={toggleAccountLock}
          onTriggerPasswordReset={triggerPasswordReset}
          onResetMfa={resetMfa}
          onRevokeSession={revokeSession}
          onRevokeAllSessions={revokeAllSessions}
          onGrantTemporaryPermission={grantTemporaryPermission}
        />
      )}

      {roleToDelete && (
        <div role="dialog" aria-modal="true" aria-labelledby="delete-custom-role-title" className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-danger-border bg-overlay p-6 text-text-primary space-y-4 shadow-dialog">
            <h3 id="delete-custom-role-title" className="text-base font-bold text-text-primary">Delete Custom Role</h3>
            <p className="text-xs text-text-secondary">
              Are you sure you want to delete this custom role? This cannot be undone and will revoke custom permissions.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRoleToDelete(null)}
                className="px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-danger hover:brightness-110 text-on-danger text-xs font-bold shadow-card cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

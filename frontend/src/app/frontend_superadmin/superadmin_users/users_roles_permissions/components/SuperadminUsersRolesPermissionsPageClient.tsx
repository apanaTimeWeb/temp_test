'use client';
// RESPONSIBILITY: Master coordinator for Role & Permission Management (Module 04) adhering to WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1 (< 300 lines).
import { useState, useEffect, useRef } from 'react';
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
import type { RoleDefinition, UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';

export default function SuperadminUsersRolesPermissionsPageClient({
  initialTab = 'roles_matrix',
}: {
  initialTab?: 'roles_matrix' | 'user_security';
} = {}) {
  const {
    roles,
    filteredRoles,
    isLoading,
    isError,
    errorMessage,
    refetch,
    userAccounts,
    roleCategoryFilter,
    setRoleCategoryFilter,
    searchQuery,
    setSearchQuery,
    createRole,
    duplicateRole,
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
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastMsg(null);
    }, 4000);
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

  // Sync selected user when userAccounts updates
  const activeSecurityUser = selectedSecurityUser
    ? userAccounts.find((u) => u.id === selectedSecurityUser.id) || selectedSecurityUser
    : null;

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 right-5 z-50 rounded-xl border border-primary/40 bg-card text-foreground px-4 py-3 shadow-xl flex items-center gap-2 backdrop-blur-md motion-safe:animate-fade-in"
        >
          <span className="w-2 h-2 rounded-full bg-primary motion-safe:animate-ping" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* Hero Header */}
      <SuperadminRolesOverviewHeader
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onCreateRole={() => {
          setCloneTemplateId(undefined);
          setIsCreateModalOpen(true);
        }}
        totalRolesCount={roles.length}
        totalUsersCount={userAccounts.length}
      />

      {/* KPI Cards */}
      <SuperadminRolesKpiCards roles={roles} userAccounts={userAccounts} />

      {isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
            <span>{errorMessage || 'Failed to load roles and permissions.'}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-destructive/30 bg-card px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/15 motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw size={12} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Main Tab Content */}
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
        />
      )}

      {/* Matrix Editor Modal */}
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

      {/* Create / Clone Role Modal */}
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

      {/* User Security & Active Sessions Modal */}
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

      {/* Delete Custom Role Confirmation Dialog */}
      {roleToDelete && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-destructive/30 bg-card p-6 text-foreground space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-foreground">Delete Custom Role</h3>
            <p className="text-xs text-muted-foreground">
              Are you sure you want to delete this custom role? This cannot be undone and will revoke custom permissions.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRoleToDelete(null)}
                className="px-4 py-2 rounded-xl border border-border bg-muted text-xs font-semibold text-foreground hover:bg-muted/80 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground text-xs font-bold shadow-md cursor-pointer"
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

'use client';
// RESPONSIBILITY: Semantic accessible table listing all roles with single-line horizontal actions and optional server-side pagination.
import { useState, useMemo } from 'react';
import SuperadminUsersRolesPagination from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminUsersRolesPagination';
import { Shield, Copy, Trash2, Edit3, Lock, Users } from 'lucide-react';
import type { RoleDefinition } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';

interface SuperadminRolesListTableProps {
  roles: RoleDefinition[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  categoryFilter: string;
  setCategoryFilter: (c: string) => void;
  onEditPermissions: (role: RoleDefinition) => void;
  onDuplicateRole: (role: RoleDefinition) => void;
  onDeleteRole: (roleId: string) => void;
  page?: number;
  pageSize?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

export default function SuperadminRolesListTable({
  roles,
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
  onEditPermissions,
  onDuplicateRole,
  onDeleteRole,
  page: controlledPage,
  pageSize: controlledPageSize,
  totalItems: controlledTotalItems,
  onPageChange,
  onPageSizeChange,
}: SuperadminRolesListTableProps) {
  const [localPage, setLocalPage] = useState(0);
  const [localPageSize, setLocalPageSize] = useState(10);

  const isServerPaged = typeof controlledTotalItems === 'number' && typeof onPageChange === 'function';
  const page = isServerPaged ? (controlledPage ?? 0) : localPage;
  const pageSize = isServerPaged ? (controlledPageSize ?? 10) : localPageSize;
  const totalItems = isServerPaged ? controlledTotalItems : roles.length;
  const handlePageChange = onPageChange ?? setLocalPage;
  const handlePageSizeChange = onPageSizeChange ?? setLocalPageSize;

  const displayedRoles = useMemo(() => {
    if (isServerPaged) return roles;
    return roles.slice(page * pageSize, (page + 1) * pageSize);
  }, [isServerPaged, roles, page, pageSize]);

  const getCategoryBadge = (category: RoleDefinition['roleCategory']) => {
    switch (category) {
      case 'internal_platform':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-primary-subtle text-primary-text border border-primary-border">Platform Internal</span>;
      case 'tenant_library':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-info-bg text-info-text border border-info-border">Tenant / Library</span>;
      case 'custom_staff':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-success-bg text-success-text border border-success-border">Custom Staff</span>;
    }
  };

  const getScopeBadge = (scope: RoleDefinition['scope']) => {
    switch (scope) {
      case 'platform_wide':
        return <span className="text-primary-text font-semibold">Platform-Wide</span>;
      case 'tenant_all_branches':
        return <span className="text-primary-text font-semibold">All Tenant Branches</span>;
      case 'single_branch':
        return <span className="text-success-text font-semibold">Assigned Branch Desk</span>;
      case 'custom_scope':
        return <span className="text-warning-text font-semibold">Custom Defined Scope</span>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Category Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border shadow-md">
        <div className="relative flex-1 min-w-[240px]">
          <input
            maxLength={250}
            type="search"
            placeholder="Search roles by name or description..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              handlePageChange(0);
            }}
            className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:ring-1 focus:ring-focus-ring outline-none"
          />
        </div>

        <div className="w-full flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All Roles' },
            { id: 'internal_platform', label: 'Platform Internal' },
            { id: 'tenant_library', label: 'Tenant & Branch' },
            { id: 'custom_staff', label: 'Custom Roles' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategoryFilter(cat.id);
                handlePageChange(0);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-all cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-primary text-on-primary shadow-xs font-bold'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Semantic Table */}
      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-surface text-text-primary border-b border-border font-bold uppercase tracking-wider text-xs whitespace-nowrap">
              <tr>
                <th scope="col" className="py-3 px-4">Role Name & System Tag</th>
                <th scope="col" className="py-3 px-4">Category</th>
                <th scope="col" className="py-3 px-4">Access Scope</th>
                <th scope="col" className="py-3 px-4">Active Users</th>
                <th scope="col" className="py-3 px-4">Temporary Perms</th>
                <th scope="col" className="py-3 px-4">Last Updated</th>
                <th scope="col" className="py-3 px-4 min-w-[200px] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-text-primary">
              {displayedRoles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-text-secondary">
                    No roles matched your search criteria.
                  </td>
                </tr>
              ) : (
                displayedRoles.map((role) => (
                  <tr key={role.id} className="hover:bg-surface motion-safe:transition-colors">
                    {/* Role Name */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="font-bold text-text-primary text-sm">{role.name}</div>
                        {role.isSystemRole ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs bg-surface text-text-secondary border border-border" title="System core role">
                            <Lock size={10} /> System
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs bg-warning-bg text-warning-text border border-warning-border">
                            <Shield size={10} /> Custom
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-text-secondary line-clamp-1 mt-0.5">{role.description}</p>
                    </td>

                    {/* Category */}
                    <td className="py-3 px-4 whitespace-nowrap">{getCategoryBadge(role.roleCategory)}</td>

                    {/* Scope */}
                    <td className="py-3 px-4 whitespace-nowrap">{getScopeBadge(role.scope)}</td>

                    {/* Users */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-text-primary font-semibold">
                        <Users size={12} className="text-primary-text" />
                        {role.userCount} users
                      </span>
                    </td>

                    {/* Temporary Expiry */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {role.temporaryExpiryAllowed ? (
                        <span className="text-success-text font-medium">Supported</span>
                      ) : (
                        <span className="text-text-secondary">Permanent Only</span>
                      )}
                    </td>

                    {/* Updated At */}
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-text-secondary">{role.updatedAt}</td>

                    {/* Single-line Horizontal Actions */}
                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-nowrap whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEditPermissions(role)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover motion-safe:transition-all font-semibold cursor-pointer shrink-0"
                          title="Open Action-Level Permission Matrix"
                        >
                          <Edit3 size={12} />
                          <span>Permissions</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDuplicateRole(role)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-info-border bg-info-bg text-info-text hover:bg-surface-hover motion-safe:transition-all font-semibold cursor-pointer shrink-0"
                          title="Duplicate this role"
                        >
                          <Copy size={12} />
                          <span>Duplicate</span>
                        </button>

                        {!role.isSystemRole && (
                          <button
                            type="button"
                            onClick={() => onDeleteRole(role.id)}
                            className="inline-flex items-center justify-center h-7 w-7 rounded-lg border border-danger-border bg-danger-bg text-danger-text hover:bg-surface-hover motion-safe:transition-all cursor-pointer shrink-0"
                            title="Delete custom role"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <SuperadminUsersRolesPagination
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={handlePageChange}
          onPageSizeChange={(size) => {
            handlePageSizeChange(size);
            handlePageChange(0);
          }}
          itemLabel="roles"
        />
      </div>
    </div>
  );
}

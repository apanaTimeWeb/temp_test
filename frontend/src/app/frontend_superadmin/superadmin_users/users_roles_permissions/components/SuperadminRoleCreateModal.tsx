'use client';
// RESPONSIBILITY: Render role creation and duplication modal dialog.
import { useEffect, useState } from 'react';
import { X, ShieldPlus, AlertCircle } from 'lucide-react';
import type { RoleDefinition, RoleCategory, RoleAccessScope } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface SuperadminRoleCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingRoles: RoleDefinition[];
  preselectedTemplateId?: string;
  onSubmit: (data: {
    name: string;
    roleCategory: RoleCategory;
    description: string;
    scope: RoleAccessScope;
    baseTemplateRoleId?: string;
  }) => { success: boolean; error?: string };
}

export default function SuperadminRoleCreateModal({
  isOpen,
  onClose,
  existingRoles,
  preselectedTemplateId,
  onSubmit,
}: SuperadminRoleCreateModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<RoleCategory>('tenant_library');
  const [scope, setScope] = useState<RoleAccessScope>('single_branch');
  const [description, setDescription] = useState('');
  const [templateId, setTemplateId] = useState(preselectedTemplateId || existingRoles[0]?.id || '');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTemplateId(preselectedTemplateId || existingRoles[0]?.id || '');
      setErrorMsg('');
    }
  }, [isOpen, preselectedTemplateId, existingRoles]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const resolvedDesc = description.trim() || `Custom role with ${scope} scope`;
    if (trimmedName.length < 3 || trimmedName.length > 50) {
      setErrorMsg('Role name must be between 3 and 50 characters.');
      return;
    }
    if (resolvedDesc.length < 5 || resolvedDesc.length > 200) {
      setErrorMsg('Description must be between 5 and 200 characters.');
      return;
    }
    const res = onSubmit({
      name: trimmedName,
      roleCategory: category,
      description: resolvedDesc,
      scope,
      baseTemplateRoleId: templateId,
    });
    if (!res.success) {
      setErrorMsg(res.error || 'Failed to create role');
    } else {
      setErrorMsg('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-primary cursor-pointer">
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2.5 rounded-xl bg-primary-subtle border border-border text-primary-text">
            <ShieldPlus size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-text-primary">Create New Role Definition</h2>
            <p className="text-xs text-text-secondary">Configure access tier, scope boundary and base permissions.</p>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="mt-4 p-3 rounded-xl border border-danger-border bg-danger-bg text-xs text-danger-text flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="my-4 space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-text-primary mb-1">Role Name *</label>
            <input maxLength={50}
              type="text"
              required
              placeholder="e.g. Senior Shift Supervisor"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary focus:border-border-focus outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-text-primary mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RoleCategory)}
                className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary focus:border-border-focus outline-none"
              >
                <option value="tenant_library">Tenant & Branch</option>
                <option value="internal_platform">Platform Internal</option>
                <option value="custom_staff">Custom Staff</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-text-primary mb-1">Access Scope</label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as RoleAccessScope)}
                className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary focus:border-border-focus outline-none"
              >
                <option value="single_branch">Single Branch Desk</option>
                <option value="tenant_all_branches">All Tenant Branches</option>
                <option value="platform_wide">Platform-Wide</option>
                <option value="custom_scope">Custom Scope</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-text-primary mb-1">Clone Base Permissions From</label>
            <SearchableCombobox
              options={[
                { value: '', label: '-- Start from Blank (No Permissions) --' },
                ...existingRoles.map((r): ComboboxOption => ({
                  value: r.id,
                  label: r.name,
                  subLabel: r.roleCategory,
                })),
              ]}
              value={templateId}
              onChange={setTemplateId}
              placeholder="Start from Blank or select role..."
              searchPlaceholder="Search role..."
              clearable={false}
              countLabel="roles"
            />
          </div>

          <div>
            <label className="block font-semibold text-text-primary mb-1">Role Description / Purpose</label>
            <textarea maxLength={1000}
              rows={2}
              placeholder="e.g. Assigned to morning supervisors handling seat check-ins and member admissions..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary focus:border-border-focus outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-xs font-bold text-on-primary shadow-card cursor-pointer"
            >
              Create Role
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

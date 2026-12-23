'use client';
// RESPONSIBILITY: Render complete action-level interactive matrix editor for 10 modules x 10 actions.
import { useState } from 'react';
import { X, ShieldCheck, CheckSquare, Square, RotateCcw, Save } from 'lucide-react';
import type {
  RoleDefinition,
  ModulePermissionMatrix,
  SystemModuleKey,
  ActionPermissionKey,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import {
  SYSTEM_MODULES,
  PERMISSION_ACTIONS,
  createEmptyPermissionMatrix,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/constants/SuperadminRolesPermissionsMetadata';

interface SuperadminRolePermissionEditorModalProps {
  role: RoleDefinition;
  onClose: () => void;
  onSave: (
    roleId: string,
    updated: ModulePermissionMatrix,
  ) => Promise<{ success: boolean; error?: string } | void> | { success: boolean; error?: string } | void;
}

export default function SuperadminRolePermissionEditorModal({
  role,
  onClose,
  onSave,
}: SuperadminRolePermissionEditorModalProps) {
  const [matrix, setMatrix] = useState<ModulePermissionMatrix>(() => JSON.parse(JSON.stringify(role.permissions)));
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const toggleCell = (m: SystemModuleKey, a: ActionPermissionKey) => {
    setMatrix((prev) => ({
      ...prev,
      [m]: {
        ...prev[m],
        [a]: !prev[m]?.[a],
      },
    }));
  };

  const toggleEntireRow = (m: SystemModuleKey) => {
    const allChecked = PERMISSION_ACTIONS.every((a) => matrix[m]?.[a.key]);
    setMatrix((prev) => {
      const nextRow = { ...prev[m] };
      PERMISSION_ACTIONS.forEach((a) => { nextRow[a.key] = !allChecked; });
      return { ...prev, [m]: nextRow };
    });
  };

  const handleApplyPreset = (preset: 'all' | 'view_only' | 'clear') => {
    const next = createEmptyPermissionMatrix();
    SYSTEM_MODULES.forEach((m) => {
      PERMISSION_ACTIONS.forEach((a) => {
        if (preset === 'all') next[m.key][a.key] = true;
        else if (preset === 'view_only') next[m.key][a.key] = a.key === 'view';
        else next[m.key][a.key] = false;
      });
    });
    setMatrix(next);
  };

  const handleSave = async () => {
    if (isSaving) return;
    setSaveError('');
    setIsSaving(true);
    try {
      const result = await onSave(role.id, matrix);
      if (result && !result.success) {
        setSaveError(result.error || 'Failed to save permissions matrix. Please try again.');
        return;
      }
      onClose();
    } catch {
      setSaveError('Failed to save permissions matrix. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-5xl rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog text-text-primary my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-primary cursor-pointer">
          <X size={18} />
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary-subtle border border-border text-primary-text">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-text-primary">Action-Level Permissions Editor</h2>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary-text border border-border">
                  {role.name}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">{role.description} • Scope: {role.scope}</p>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className="text-text-secondary font-semibold mr-1">Presets:</span>
            <button
              type="button"
              onClick={() => handleApplyPreset('all')}
              className="px-2.5 py-1 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover font-semibold cursor-pointer"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('view_only')}
              className="px-2.5 py-1 rounded-lg border border-info-border bg-info-bg text-info-text hover:bg-surface-hover font-semibold cursor-pointer"
            >
              View Only
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('clear')}
              className="px-2.5 py-1 rounded-lg border border-border bg-surface text-text-primary hover:bg-surface-hover font-semibold cursor-pointer"
            >
              Clear All
            </button>
          </div>
        </div>

        {saveError && (
          <div className="mt-3 rounded-xl border border-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger-text" role="alert">
            {saveError}
          </div>
        )}

        {/* Matrix Scrollable Body */}
        <div className="overflow-auto my-4 flex-1 border border-border rounded-xl bg-page">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-surface text-text-primary sticky top-0 z-10 border-b border-border font-bold uppercase tracking-wider text-xs whitespace-nowrap">
              <tr>
                <th scope="col" className="py-2.5 px-3 min-w-[180px]">Module / Service</th>
                {PERMISSION_ACTIONS.map((a) => (
                  <th key={a.key} scope="col" className="py-2.5 px-2 text-center min-w-[70px]" title={a.description}>
                    <div className="flex flex-col items-center">
                      <span>{a.label}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {SYSTEM_MODULES.map((mod) => (
                <tr key={mod.key} className="hover:bg-surface motion-safe:transition-colors">
                  {/* Module Name + Row Select Toggle */}
                  <td className="py-2.5 px-3 font-semibold text-text-primary">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-text-primary">{mod.label}</div>
                        <div className="text-xs text-text-secondary font-normal">{mod.category}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleEntireRow(mod.key)}
                        className="text-xs text-primary-text hover:opacity-80 underline shrink-0 cursor-pointer"
                        title="Toggle all actions in this row"
                      >
                        All
                      </button>
                    </div>
                  </td>

                  {/* 10 Action Checkboxes */}
                  {PERMISSION_ACTIONS.map((act) => {
                    const isChecked = !!matrix[mod.key]?.[act.key];
                    return (
                      <td key={act.key} className="py-2.5 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => toggleCell(mod.key, act.key)}
                          className={`inline-flex items-center justify-center h-6 w-6 rounded-md motion-safe:transition-all cursor-pointer ${
                            isChecked
                              ? 'bg-success-bg border border-success-border text-success-text hover:bg-success-bg'
                              : 'bg-card border border-border text-transparent hover:border-border-focus'
                          }`}
                          title={`${mod.label} - ${act.label}: ${isChecked ? 'Allowed' : 'Denied'}`}
                        >
                          {isChecked ? <CheckSquare size={13} /> : <Square size={13} className="text-text-secondary" />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border shrink-0">
          <p className="text-xs text-text-secondary">
            Changes apply instantly to all active accounts assigned to <strong>{role.name}</strong>.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-xs font-bold text-on-primary shadow-card cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Save size={14} />
              <span>{isSaving ? 'Saving...' : 'Save Permissions Matrix'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

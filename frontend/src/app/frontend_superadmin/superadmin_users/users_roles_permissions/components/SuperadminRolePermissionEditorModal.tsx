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
  onSave: (roleId: string, updated: ModulePermissionMatrix) => void;
}

export default function SuperadminRolePermissionEditorModal({
  role,
  onClose,
  onSave,
}: SuperadminRolePermissionEditorModalProps) {
  const [matrix, setMatrix] = useState<ModulePermissionMatrix>(() => JSON.parse(JSON.stringify(role.permissions)));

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

  const handleSave = () => {
    onSave(role.id, matrix);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-5xl rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xl text-foreground my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground cursor-pointer">
          <X size={18} />
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/15 border border-primary/30 text-primary">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-foreground">Action-Level Permissions Editor</h2>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30">
                  {role.name}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">{role.description} • Scope: {role.scope}</p>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className="text-muted-foreground font-semibold mr-1">Presets:</span>
            <button
              type="button"
              onClick={() => handleApplyPreset('all')}
              className="px-2.5 py-1 rounded-lg border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 font-semibold cursor-pointer"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('view_only')}
              className="px-2.5 py-1 rounded-lg border border-info/30 bg-info/10 text-info hover:bg-info/20 font-semibold cursor-pointer"
            >
              View Only
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('clear')}
              className="px-2.5 py-1 rounded-lg border border-border bg-muted text-foreground hover:bg-muted/80 font-semibold cursor-pointer"
            >
              Clear All
            </button>
          </div>
        </div>

        {/* Matrix Scrollable Body */}
        <div className="overflow-auto my-4 flex-1 border border-border rounded-xl bg-background">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-muted/60 text-foreground sticky top-0 z-10 border-b border-border font-bold uppercase tracking-wider text-xs whitespace-nowrap">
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
            <tbody className="divide-y divide-border/50">
              {SYSTEM_MODULES.map((mod) => (
                <tr key={mod.key} className="hover:bg-muted/40 motion-safe:transition-colors">
                  {/* Module Name + Row Select Toggle */}
                  <td className="py-2.5 px-3 font-semibold text-foreground">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-foreground">{mod.label}</div>
                        <div className="text-xs text-muted-foreground font-normal">{mod.category}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleEntireRow(mod.key)}
                        className="text-xs text-primary hover:text-primary/80 underline shrink-0 cursor-pointer"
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
                              ? 'bg-success/20 border border-success/50 text-success hover:bg-success/30'
                              : 'bg-card border border-border text-transparent hover:border-primary/50'
                          }`}
                          title={`${mod.label} - ${act.label}: ${isChecked ? 'Allowed' : 'Denied'}`}
                        >
                          {isChecked ? <CheckSquare size={13} /> : <Square size={13} className="text-muted-foreground" />}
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
          <p className="text-xs text-muted-foreground">
            Changes apply instantly to all active accounts assigned to <strong>{role.name}</strong>.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-xs font-bold text-primary-foreground shadow-md cursor-pointer"
            >
              <Save size={14} />
              <span>Save Permissions Matrix</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  X, Sliders, CheckCircle, AlertTriangle, ShieldCheck,
  Check
} from 'lucide-react';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { SUPERADMIN_MANAGER_MODULES_CATALOG } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/constants/SuperadminLibrariesManagerModulesCatalog';

interface SuperadminLibrariesManagerModulesModalProps {
  lib: SuperadminLibrariesLibrary;
  onClose: () => void;
  onSaveModules: (tenantId: string, modules: Record<string, boolean>) => void;
}

export default function SuperadminLibrariesManagerModulesModal({
  lib,
  onClose,
  onSaveModules,
}: SuperadminLibrariesManagerModulesModalProps) {
  const [modules, setModules] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    SUPERADMIN_MANAGER_MODULES_CATALOG.forEach((mod) => {
      if (lib.managerModules && lib.managerModules[mod.key] !== undefined) {
        initial[mod.key] = lib.managerModules[mod.key];
      } else {
        initial[mod.key] = mod.defaultOn ?? true;
      }
    });
    return initial;
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  const toggleModule = (key: string) => {
    setModules((prev) => ({ ...prev, [key]: !prev[key] }));
    setSavedSuccess(false);
  };

  const handleSelectAll = () => {
    const updated: Record<string, boolean> = {};
    SUPERADMIN_MANAGER_MODULES_CATALOG.forEach((mod) => {
      updated[mod.key] = true;
    });
    setModules(updated);
    setSavedSuccess(false);
  };

  const handleDeselectAll = () => {
    const updated: Record<string, boolean> = {};
    SUPERADMIN_MANAGER_MODULES_CATALOG.forEach((mod) => {
      updated[mod.key] = false;
    });
    setModules(updated);
    setSavedSuccess(false);
  };

  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleSave = () => {
    onSaveModules(lib.id, modules);
    setSavedSuccess(true);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, 600);
  };

  const enabledCount = Object.values(modules).filter(Boolean).length;
  const categories = Array.from(new Set(SUPERADMIN_MANAGER_MODULES_CATALOG.map((m) => m.category)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-modules-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-overlay-backdrop backdrop-blur-sm motion-safe:animate-in fade-in motion-safe:duration-200"
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-card text-text-primary shadow-dialog overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border bg-surface">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-subtle border border-border text-primary-text shrink-0">
              <Sliders size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="manager-modules-modal-title" className="text-base sm:text-lg font-bold text-text-primary">
                  Manager Panel Module Permissions
                </h2>
                <span className="px-2 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-primary-subtle text-primary-text border border-border">
                  {enabledCount} / {SUPERADMIN_MANAGER_MODULES_CATALOG.length} Active
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5 truncate">
                Target Library: <strong className="text-text-primary">{lib.name}</strong> ({lib.owner})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
            title="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Info Banner */}
        <div className="p-3.5 bg-surface border-b border-border flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-primary-text">
            <ShieldCheck size={16} className="text-primary-text shrink-0" />
            <span>Control which operational tools branch managers and desk staff can access for this library.</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-xs text-primary-text hover:underline cursor-pointer"
            >
              Enable All
            </button>
            <span className="text-text-secondary">|</span>
            <button
              type="button"
              onClick={handleDeselectAll}
              className="text-xs text-text-secondary hover:text-text-primary underline cursor-pointer"
            >
              Disable All
            </button>
          </div>
        </div>

        {/* Scrollable Catalog grouped by Category */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {categories.map((cat) => {
            const catModules = SUPERADMIN_MANAGER_MODULES_CATALOG.filter((m) => m.category === cat);
            return (
              <div key={cat} className="space-y-2.5">
                <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider px-1">
                  {cat} Modules
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {catModules.map((mod) => {
                    const isEnabled = Boolean(modules[mod.key]);
                    const IconComp = mod.icon;
                    return (
                      <button
                        key={mod.key}
                        type="button"
                        onClick={() => toggleModule(mod.key)}
                        className={`text-left p-3.5 rounded-xl border motion-safe:transition-all flex items-start gap-3 cursor-pointer ${
                          isEnabled
                            ? 'border-border-focus bg-primary-subtle shadow-xs'
                            : 'border-border bg-surface opacity-75 hover:opacity-100 hover:border-border-focus'
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg border shrink-0 motion-safe:transition-colors ${
                            isEnabled
                              ? 'bg-primary text-on-primary border-border-focus'
                              : 'bg-card border-border text-text-secondary'
                          }`}
                        >
                          <IconComp size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className={`text-xs font-bold ${isEnabled ? 'text-text-primary' : 'text-text-secondary'}`}>
                              {mod.name}
                            </span>
                            <span
                              className={`h-4 w-4 rounded-md border flex items-center justify-center shrink-0 text-xs ${
                                isEnabled
                                  ? 'bg-primary border-border-focus text-on-primary'
                                  : 'border-border bg-card text-transparent'
                              }`}
                            >
                              {isEnabled && <Check size={11} strokeWidth={3} />}
                            </span>
                          </div>
                          <p className="text-xs text-text-secondary mt-1 line-clamp-2 leading-relaxed">
                            {mod.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-surface flex flex-wrap items-center justify-between gap-3">
          <div>
            {savedSuccess && (
              <span className="inline-flex items-center gap-1.5 text-xs text-success-text font-semibold motion-safe:animate-in fade-in">
                <CheckCircle size={14} /> Module permissions saved!
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-primary hover:bg-primary-hover text-on-primary shadow-card motion-safe:transition-all cursor-pointer active:scale-95"
            >
              Save Permissions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

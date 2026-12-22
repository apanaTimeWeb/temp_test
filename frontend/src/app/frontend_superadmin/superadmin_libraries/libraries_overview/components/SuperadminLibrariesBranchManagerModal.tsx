'use client';

import React, { useEffect, useState } from 'react';
import {
  X, Building2, MapPin, Armchair, Clock, UserCheck, Plus,
  KeyRound, ShieldCheck, AlertCircle, Phone, Mail, Store
} from 'lucide-react';
import type { SuperadminLibrariesLibrary, SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import SuperadminLibrariesBranchAddForm from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesBranchAddForm';

interface SuperadminLibrariesBranchManagerModalProps {
  lib: SuperadminLibrariesLibrary;
  onClose: () => void;
  onAddBranch: (tenantId: string, branch: SuperadminBranchRecord) => void;
  onToggleAdminPanel: (tenantId: string) => void;
}

export default function SuperadminLibrariesBranchManagerModal({
  lib,
  onClose,
  onAddBranch,
  onToggleAdminPanel,
}: SuperadminLibrariesBranchManagerModalProps) {
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const branches = lib.branchList || [
    {
      id: `br-${lib.id}-1`,
      name: `${lib.name} Main Branch`,
      code: 'MB-01',
      city: lib.location,
      address: 'Main Facility Address',
      seats: Math.max(80, Math.floor((lib.students || 100) / (lib.branches || 1))),
      shifts: 3,
      managerName: lib.owner,
      managerPhone: lib.phone,
      managerEmail: lib.email,
      status: 'Active' as const,
    },
  ];

  const handleCreateBranch = (newBranchData: Omit<SuperadminBranchRecord, 'id'>) => {
    const newBranch: SuperadminBranchRecord = {
      ...newBranchData,
      id: `br-${lib.id}-${Date.now().toString(36)}`,
    };
    onAddBranch(lib.id, newBranch);
    setShowAddForm(false);
  };

  const isAdminPanelEnabled = lib.adminPanelEnabled ?? true;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="branch-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-overlay-backdrop backdrop-blur-sm motion-safe:animate-in fade-in motion-safe:duration-200"
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-card text-text-primary shadow-dialog overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border bg-surface">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-subtle border border-border text-primary-text shrink-0">
              <Building2 size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="branch-modal-title" className="text-base sm:text-lg font-bold text-text-primary truncate">
                  {lib.name}
                </h2>
                <span className="px-2 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-primary-subtle text-primary-text border border-border">
                  {branches.length} {branches.length === 1 ? 'Branch' : 'Branches'}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5 truncate">
                Owner / Single Admin: <strong className="text-text-primary">{lib.owner}</strong> ({lib.email})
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

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Admin Panel Master Toggle Section */}
          <div className="rounded-xl border border-border bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-xl border border-border shrink-0 ${isAdminPanelEnabled ? 'bg-success-bg text-success-text' : 'bg-warning-bg text-warning-text'}`}>
                {isAdminPanelEnabled ? <ShieldCheck size={20} /> : <AlertCircle size={20} />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-text-primary">Admin Panel Access</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold border border-border ${isAdminPanelEnabled ? 'bg-success-bg text-success-text' : 'bg-warning-bg text-warning-text'}`}>
                    {isAdminPanelEnabled ? 'ENABLED (Multi-Branch Command)' : 'DISABLED (Manager-Only Mode)'}
                  </span>
                </div>
                <p className="text-xs text-text-secondary mt-1">
                  {isAdminPanelEnabled
                    ? 'Owner has full Admin Panel to manage staff, multi-branch financial reports, and branch assignments.'
                    : 'Admin panel is turned OFF. The owner operates directly through the Manager Panel for their branch.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleAdminPanel(lib.id)}
              className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-border motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer ${
                isAdminPanelEnabled
                  ? 'bg-danger-bg text-danger-text hover:opacity-90'
                  : 'bg-success-bg text-success-text hover:opacity-90'
              }`}
            >
              <KeyRound size={13} />
              <span>{isAdminPanelEnabled ? 'Turn Admin Panel OFF' : 'Turn Admin Panel ON'}</span>
            </button>
          </div>

          {/* Branches Section Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
                <Store size={15} className="text-primary-text" />
                <span>Physical Branches under this Admin</span>
              </h3>
              <p className="text-xs text-text-secondary">All physical locations share this single tenant identity and billing account.</p>
            </div>
            {!showAddForm && (
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary text-xs font-bold motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer shadow-xs"
              >
                <Plus size={13} />
                <span>+ Add Branch</span>
              </button>
            )}
          </div>

          {/* Add Branch Inline Form */}
          {showAddForm && (
            <SuperadminLibrariesBranchAddForm
              libraryLocation={lib.location}
              defaultPhone={lib.phone}
              defaultEmail={lib.email}
              totalExistingBranches={branches.length}
              onCancel={() => setShowAddForm(false)}
              onSubmit={handleCreateBranch}
            />
          )}

          {/* Branches List */}
          <div className="space-y-3">
            {branches.map((br, idx) => (
              <div
                key={br.id || idx}
                className="rounded-xl border border-border bg-surface p-4 hover:border-border-focus motion-safe:transition-all shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-primary-subtle text-primary-text border border-border">
                        {br.code}
                      </span>
                      <h4 className="text-sm font-bold text-text-primary">{br.name}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold border border-border ${
                        br.status === 'Active'
                          ? 'bg-success-bg text-success-text'
                          : br.status === 'Maintenance'
                          ? 'bg-warning-bg text-warning-text'
                          : 'bg-info-bg text-info-text'
                      }`}>
                        {br.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-text-secondary">
                      <MapPin size={12} className="text-primary-text shrink-0" />
                      <span>{br.address || br.city}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1.5 text-text-secondary">
                      <Armchair size={13} className="text-info-text" />
                      <span className="font-semibold text-text-primary">{br.seats}</span> Seats
                    </div>
                    <div className="flex items-center gap-1.5 text-text-secondary">
                      <Clock size={13} className="text-primary-text" />
                      <span className="font-semibold text-text-primary">{br.shifts}</span> Shifts
                    </div>
                  </div>
                </div>

                {/* Manager Assignment */}
                <div className="mt-3 pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-text-secondary">
                  <div className="flex items-center gap-2">
                    <UserCheck size={13} className="text-success-text shrink-0" />
                    <span>Assigned Manager: <strong className="text-text-primary">{br.managerName || 'Unassigned'}</strong></span>
                  </div>
                  {br.managerPhone && (
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span className="flex items-center gap-1 text-text-secondary">
                        <Phone size={11} className="text-success-text" /> {br.managerPhone}
                      </span>
                      {br.managerEmail && (
                        <span className="flex items-center gap-1 text-text-secondary">
                          <Mail size={11} className="text-purple-text" /> {br.managerEmail}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-surface flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-text-secondary">
            Total Capacity across {branches.length} branches: <strong className="text-text-primary">{branches.reduce((sum, b) => sum + (b.seats || 0), 0)} Seats</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold rounded-xl border border-border bg-card text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

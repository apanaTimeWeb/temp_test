'use client';
/** Responsibility: Step C of Library Creation Wizard; manages multi-branch provisioning respecting dynamic plan branch limits (default max_branches = 3). */
import { useState } from 'react';
import { GitBranch, Plus, Trash2, Building, Clock, Users, ShieldCheck } from 'lucide-react';
import type {
  LibraryBranchCreationItem,
  LibraryProvisioningPlan,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

interface StepBranchesProps {
  branches: LibraryBranchCreationItem[];
  onChange: (updated: LibraryBranchCreationItem[]) => void;
  plan: LibraryProvisioningPlan;
  libraryCodePrefix: string;
}

const INPUT_CLS =
  'w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring';
const LABEL_CLS = 'block text-xs font-semibold text-text-secondary mb-1';

export default function SuperadminLibrariesCreateStepBranches({
  branches,
  onChange,
  plan,
  libraryCodePrefix,
}: StepBranchesProps) {
  const [activeTab, setActiveTab] = useState(0);

  const canAddMore = branches.length < plan.maxBranches;

  const handleAddBranch = () => {
    if (!canAddMore) return;
    const nextIndex = branches.length + 1;
    const newBranch: LibraryBranchCreationItem = {
      id: `br-${Date.now()}-${nextIndex}`,
      branchName: `Branch ${nextIndex}`,
      branchCode: `${libraryCodePrefix || 'LIB'}-BR${nextIndex.toString().padStart(2, '0')}`,
      branchAddress: '',
      contactNumber: '',
      branchEmail: '',
      branchManager: '',
      openingDate: new Date().toISOString().split('T')[0],
      workingHours: '06:00 AM - 11:00 PM',
      weeklyHolidays: 'None (Open 7 Days)',
      status: 'Active',
      allowedModules: { lockers: true, members: true, seats: true, finance: true, accounts: true, communication: true },
      capacitySeats: 150,
      hasAirConditioning: true,
      hasLockers: true,
    };
    onChange([...branches, newBranch]);
    setActiveTab(branches.length);
  };

  const handleRemoveBranch = (index: number) => {
    if (branches.length <= 1) return;
    const updated = branches.filter((_, i) => i !== index);
    onChange(updated);
    setActiveTab(Math.max(0, activeTab - 1));
  };

  const currentBranch = branches[activeTab] || branches[0];

  const updateCurrent = (fields: Partial<LibraryBranchCreationItem>) => {
    const updated = [...branches];
    updated[activeTab] = { ...currentBranch, ...fields };
    onChange(updated);
  };

  const toggleModule = (moduleKey: keyof LibraryBranchCreationItem['allowedModules']) => {
    const cur = currentBranch.allowedModules;
    updateCurrent({ allowedModules: { ...cur, [moduleKey]: !cur[moduleKey] } });
  };

  return (
    <div className="space-y-4">
      {/* Header and Branch Quota Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border">
        <div className="flex items-center gap-2">
          <GitBranch size={18} className="text-info-text" />
          <h3 className="text-sm font-bold text-text-primary">Section C: Branch Provisioning</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-info-bg text-info-text border border-border">
            Plan Quota: {branches.length} of {plan.maxBranches} Branches
          </span>
          {canAddMore && (
            <button
              type="button"
              onClick={handleAddBranch}
              className="inline-flex items-center gap-1 text-xs font-bold text-on-primary bg-primary hover:bg-primary-hover px-3 py-1 rounded-lg motion-safe:transition-all cursor-pointer shadow-xs"
            >
              <Plus size={13} />
              <span>Add Branch</span>
            </button>
          )}
        </div>
      </div>

      {/* Branch Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        {branches.map((b, idx) => (
          <button
            key={b.id || idx}
            type="button"
            onClick={() => setActiveTab(idx)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 motion-safe:transition-all cursor-pointer shrink-0 ${
              activeTab === idx
                ? 'bg-info-bg text-info-text border border-border-focus shadow-xs'
                : 'bg-surface text-text-secondary hover:text-text-primary border border-border'
            }`}
          >
            <span>{b.branchName || `Branch ${idx + 1}`}</span>
            {branches.length > 1 && (
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveBranch(idx);
                }}
                className="hover:text-danger-text p-0.5"
                title="Remove branch"
              >
                <Trash2 size={11} />
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Active Branch Form */}
      {currentBranch && (
        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLS}>
                Branch Name <span className="text-danger-text">*</span>
              </label>
              <input maxLength={100}
                type="text"
                required
                placeholder="e.g. South Extension Main Branch"
                value={currentBranch.branchName}
                onChange={(e) => updateCurrent({ branchName: e.target.value })}
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label className={LABEL_CLS}>
                Unique Branch Code <span className="text-danger-text">*</span>
              </label>
              <input maxLength={30}
                type="text"
                required
                placeholder="e.g. APX-BR01"
                value={currentBranch.branchCode}
                onChange={(e) => updateCurrent({ branchCode: e.target.value.toUpperCase() })}
                className={`${INPUT_CLS} font-mono font-bold text-info-text`}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLS}>
              Branch Address <span className="text-danger-text">*</span>
            </label>
            <input maxLength={250}
              type="text"
              required
              placeholder="e.g. 2nd Floor, Apex Plaza, Main Market, South Ext Part 1"
              value={currentBranch.branchAddress}
              onChange={(e) => updateCurrent({ branchAddress: e.target.value })}
              className={INPUT_CLS}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className={LABEL_CLS}>Contact Number</label>
              <input maxLength={15}
                type="tel"
                inputMode="tel"
                pattern="^[0-9+\-\s()]{7,15}$"
                placeholder="+91 98765 11111"
                value={currentBranch.contactNumber}
                onChange={(e) => updateCurrent({ contactNumber: e.target.value.replace(/[^0-9+\-\s()]/g, '') })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Branch Email</label>
              <input maxLength={254}
                type="email"
                placeholder="branch1@apexlibrary.in"
                value={currentBranch.branchEmail}
                onChange={(e) => updateCurrent({ branchEmail: e.target.value })}
                aria-invalid={Boolean(currentBranch.branchEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(currentBranch.branchEmail.trim()))}
                className={INPUT_CLS}
              />
              {currentBranch.branchEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(currentBranch.branchEmail.trim()) && (
                <p className="text-xs text-danger-text mt-1 font-medium" role="alert">
                  Enter a valid email address (e.g. branch@domain.com).
                </p>
              )}
            </div>
            <div>
              <label className={LABEL_CLS}>Branch Manager</label>
              <input maxLength={100}
                type="text"
                placeholder="e.g. Vikram Mehta"
                value={currentBranch.branchManager}
                onChange={(e) => updateCurrent({ branchManager: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className={LABEL_CLS}>Working Hours</label>
              <input maxLength={100}
                type="text"
                value={currentBranch.workingHours}
                onChange={(e) => updateCurrent({ workingHours: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Weekly Holidays</label>
              <input maxLength={30}
                type="text"
                value={currentBranch.weeklyHolidays}
                onChange={(e) => updateCurrent({ weeklyHolidays: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Branch Status</label>
              <select
                value={currentBranch.status}
                onChange={(e) => updateCurrent({ status: e.target.value as 'Active' | 'Setup' | 'Maintenance' })}
                className={`${INPUT_CLS} cursor-pointer`}
              >
                <option value="Active">Active</option>
                <option value="Setup">Setup / In Progress</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          {/* Allowed Modules & Branch Specific Settings */}
          <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2.5">
            <span className="text-xs font-bold text-info-text block">Allowed Modules for this Branch</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-text-secondary">
              {Object.entries(currentBranch.allowedModules).map(([modKey, isAllowed]) => (
                <label key={modKey} className="flex items-center gap-2 cursor-pointer capitalize">
                  <input
                    type="checkbox"
                    checked={isAllowed}
                    onChange={() => toggleModule(modKey as keyof LibraryBranchCreationItem['allowedModules'])}
                    className="rounded border-border text-primary focus:ring-focus-ring"
                  />
                  <span>{modKey}</span>
                </label>
              ))}
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-text-secondary flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span>Capacity:</span>
                <input
                  type="number"
                  min={10}
                  max={5000}
                  value={currentBranch.capacitySeats}
                  onChange={(e) => updateCurrent({ capacitySeats: Number(e.target.value) })}
                  className="w-20 rounded-lg border border-border bg-input px-2 py-1 text-xs text-text-primary font-bold"
                />
                <span>Seats</span>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={currentBranch.hasAirConditioning}
                    onChange={(e) => updateCurrent({ hasAirConditioning: e.target.checked })}
                    className="rounded border-border text-primary"
                  />
                  <span>AC Cooling</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={currentBranch.hasLockers}
                    onChange={(e) => updateCurrent({ hasLockers: e.target.checked })}
                    className="rounded border-border text-primary"
                  />
                  <span>Lockers</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

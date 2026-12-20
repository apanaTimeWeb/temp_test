'use client';
/** Responsibility: Allowed modules and capacity controls sub-section for Step C branch creation. */
import type { LibraryBranchCreationItem } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

interface BranchModulesProps {
  branch: LibraryBranchCreationItem;
  onUpdate: (fields: Partial<LibraryBranchCreationItem>) => void;
  onToggleModule: (moduleKey: keyof LibraryBranchCreationItem['allowedModules']) => void;
}

export default function SuperadminLibrariesCreateStepBranchModules({
  branch,
  onUpdate,
  onToggleModule,
}: BranchModulesProps) {
  return (
    <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2.5">
      <span className="text-xs font-bold text-info-text block">Allowed Modules for this Branch</span>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-text-secondary">
        {Object.entries(branch.allowedModules).map(([modKey, isAllowed]) => (
          <label key={modKey} className="flex items-center gap-2 cursor-pointer capitalize">
            <input
              type="checkbox"
              checked={isAllowed}
              onChange={() => onToggleModule(modKey as keyof LibraryBranchCreationItem['allowedModules'])}
              className="rounded border-border text-primary-text focus:ring-focus-ring"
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
            value={branch.capacitySeats}
            onChange={(e) => onUpdate({ capacitySeats: Number(e.target.value) })}
            className="w-20 rounded-lg border border-border bg-input px-2 py-1 text-xs text-text-primary font-bold"
          />
          <span>Seats</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={branch.hasAirConditioning}
              onChange={(e) => onUpdate({ hasAirConditioning: e.target.checked })}
              className="rounded border-border text-primary-text"
            />
            <span>AC Cooling</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={branch.hasLockers}
              onChange={(e) => onUpdate({ hasLockers: e.target.checked })}
              className="rounded border-border text-primary-text"
            />
            <span>Lockers</span>
          </label>
        </div>
      </div>
    </div>
  );
}

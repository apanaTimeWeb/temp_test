'use client';
// RESPONSIBILITY: Render complete branch profile, help desk contact, and live Parent Library Plan/Seat/Locker quota preview.
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { X, Building2, MapPin, Phone, Mail, Clock, Armchair, Wallet, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { displayValue } from '@/lib/display_value';
import {
  formatBranchAddress,
  maskBranchPhone,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_mappers';
import type {
  SuperadminBranchRecord,
  SuperadminLibraryOption,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import SuperadminBranchesOverviewParentPlanPreview from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewParentPlanPreview';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface SuperadminBranchesOverviewDetailsModalProps {
  branch: SuperadminBranchRecord;
  library?: SuperadminLibraryOption | null;
  onClose: () => void;
}

export default function SuperadminBranchesOverviewDetailsModal({
  branch,
  library,
  onClose,
}: SuperadminBranchesOverviewDetailsModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useModalScrollLock(Boolean(mounted));

  useEffect(() => {
    if (!mounted) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mounted, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 md:p-6 overflow-hidden motion-safe:animate-in fade-in motion-safe:duration-200"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-4xl rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary max-h-[90vh] overflow-hidden flex flex-col motion-safe:animate-in zoom-in-95 motion-safe:duration-200 ease-out"
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-branch-details-title"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close branch details dialog"
          className="absolute top-4 right-4 text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
        >
          <X size={18} strokeWidth={2} />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2.5 rounded-xl bg-primary-subtle border border-border text-primary-text">
            <Building2 size={18} strokeWidth={2} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="superadmin-branch-details-title" className="text-lg font-bold text-text-primary">
                {branch.name}
              </h2>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-primary-subtle text-primary-text border border-border">
                {branch.code}
              </span>
            </div>
            <p className="text-xs text-text-secondary">Parent Organization: {branch.libraryName} ({branch.libraryId})</p>
          </div>
        </div>

        <div className="my-4 space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          {/* Status and Physical Asset Summary */}
          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl border border-border bg-card">
              <p className="text-xs text-text-secondary uppercase font-semibold">Status</p>
              <p className="text-sm font-bold capitalize mt-1 text-success-text">{branch.status}</p>
            </div>
            <div className="p-3 rounded-xl border border-border bg-card">
              <p className="text-xs text-text-secondary uppercase font-semibold">Seat Capacity</p>
              <p className="text-sm font-bold text-warning-text mt-1 flex items-center gap-1">
                <Armchair size={18} strokeWidth={2} />
                {branch.capacity > 0
                  ? `${branch.configuredSeats ?? 0} / ${branch.capacity} cap`
                  : (branch.configuredSeats ?? 0) > 0
                    ? `${branch.configuredSeats ?? 0} seats`
                    : 'Library Plan Quota'}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-border bg-card">
              <p className="text-xs text-text-secondary uppercase font-semibold">Operating Shifts</p>
              <p className="text-sm font-bold text-info-text mt-1 flex items-center gap-1">
                <Clock size={18} strokeWidth={2} />
                {branch.workingHours ? 'Configured' : 'Full Day'}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-border bg-card">
              <p className="text-xs text-text-secondary uppercase font-semibold">Petty Cash</p>
              <p className="text-sm font-bold text-text-secondary mt-1 flex items-center gap-1">
                <Wallet size={18} strokeWidth={2} />
                {branch.cashBalance > 0 ? `₹${Number(branch.cashBalance).toLocaleString('en-IN')}` : 'Managed by Admin'}
              </p>
            </div>
          </div>

          {/* Location & Contact */}
          <div className="p-4 rounded-xl border border-border bg-card space-y-2 text-xs">
            <p className="text-xs font-bold text-text-primary flex items-center gap-1.5">
              <MapPin size={18} strokeWidth={2} /> Location &amp; Address
            </p>
            <p className="text-text-primary">{formatBranchAddress(branch.address, branch.city, branch.state, branch.pinCode)}</p>
            <div className="flex flex-wrap items-center gap-4 text-text-secondary pt-1">
              <span className="flex items-center gap-1">
                <Phone size={14} aria-hidden="true" />
                {displayValue(maskBranchPhone(branch.phone))}
              </span>
              <span className="flex items-center gap-1">
                <Mail size={14} aria-hidden="true" />
                {displayValue(branch.email)}
              </span>
            </div>
          </div>

          {/* Help Desk Contact & Admin */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-border bg-card">
              <p className="font-bold text-info-text mb-1">Branch Help Desk Contact</p>
              <p className="font-semibold text-text-primary">{displayValue(maskBranchPhone(branch.phone))}</p>
              <p className="text-text-secondary mt-0.5">{displayValue(branch.email)}</p>
              <p className="text-xs text-text-secondary mt-1">Branch managers are created and assigned by the Library Admin.</p>
            </div>
            <div className="p-3.5 rounded-xl border border-border bg-card">
              <p className="font-bold text-primary-text mb-1">Authorized Library Admin</p>
              <p className="font-semibold text-text-primary">{displayValue(branch.adminName)}</p>
              <p className="text-text-secondary mt-0.5">{displayValue(branch.adminEmail)}</p>
              <p className="text-xs text-text-secondary mt-1">Supervises all branches under {branch.libraryName}.</p>
            </div>
          </div>

          {/* Operational Hours */}
          <div className="p-3.5 rounded-xl border border-border bg-card flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-text-secondary">
              <Clock size={18} strokeWidth={2} className="text-primary-text" />
              <span>Working Hours: <strong className="text-text-primary">{branch.workingHours || '08:00 AM - 10:00 PM'}</strong></span>
            </div>
            <span className="text-text-secondary">Holidays: {branch.weeklyHolidays || 'Sunday'}</span>
          </div>

          {/* Live Parent Library Plan, Seat/Locker Quota & Portal Modules */}
          {library ? (
            <SuperadminBranchesOverviewParentPlanPreview library={library} />
          ) : (
            <div className="p-3.5 rounded-xl border border-border bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-text-secondary">
                <ShieldCheck size={18} strokeWidth={2} className="text-success-text shrink-0" />
                <span>Branch modules, seat limits, and locker limits are inherited from the Parent Library Plan.</span>
              </div>
              <Link
                href="/superadmin/superadmin_features/features_overview"
                data-testid="superadmin_branches_overview-details-features-link"
                className="inline-flex items-center gap-1 font-bold text-primary-text hover:underline shrink-0"
              >
                <span>Manage Feature Overrides</span>
                <ArrowUpRight size={14} strokeWidth={2} />
              </Link>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-surface hover:bg-surface-hover text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

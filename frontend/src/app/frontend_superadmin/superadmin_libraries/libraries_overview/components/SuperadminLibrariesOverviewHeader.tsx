'use client';
/** Responsibility: Superadmin Libraries Overview Header; renders the hero banner with the primary Create New Library Account CTA and roster export tools. */
import { Building2, Download, FileSpreadsheet, Printer, RefreshCw, ShieldCheck } from 'lucide-react';

interface SuperadminLibrariesOverviewHeaderProps {
  onCreateNew: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrintRoster: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function SuperadminLibrariesOverviewHeader({
  onCreateNew,
  onExportCsv,
  onExportExcel,
  onPrintRoster,
  onRefresh,
  isRefreshing = false,
}: SuperadminLibrariesOverviewHeaderProps) {
  return (
    <div className="w-full max-w-full min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        {/* Left: Titles & Meta Chips */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" />
              Live Multi-Tenant Core
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-border">
              <ShieldCheck size={12} className="text-primary-text" />
              SuperAdmin Scope
            </span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary flex items-center gap-2.5">
              <Building2 className="text-primary-text shrink-0" size={28} />
              <span>Library Account Management</span>
            </h1>
          </div>

          <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
            Centralized multi-tenant account provisioning. Create isolated tenant workspaces, assign administrative roles, manage multi-branch quotas, and control operational modules without manual deployments.
          </p>
        </div>

        {/* Right: Primary Create Action & Export Tools */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          {/* Quick Roster Export & Refresh Tools */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                aria-label="Refresh directory"
                className="p-2.5 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary disabled:opacity-50 motion-safe:transition-all cursor-pointer"
                title="Refresh Directory"
              >
                <RefreshCw size={15} className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
              </button>
            )}
            <button
              type="button"
              onClick={onExportCsv}
              className="p-2.5 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all cursor-pointer"
              title="Export to CSV"
            >
              <Download size={15} />
            </button>
            <button
              type="button"
              onClick={onExportExcel}
              className="p-2.5 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all cursor-pointer"
              title="Export to Excel (.xls)"
            >
              <FileSpreadsheet size={15} />
            </button>
            <button
              type="button"
              onClick={onPrintRoster}
              className="p-2.5 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all cursor-pointer"
              title="Print Library Directory Roster"
            >
              <Printer size={15} />
            </button>
          </div>

          {/* Primary CTA: Create New Library Account */}
          <button
            type="button"
            onClick={onCreateNew}
            id="superadmin-create-library-btn"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs sm:text-sm font-extrabold shadow-card motion-safe:transition-all motion-safe:hover:scale-[1.02] motion-safe:active:scale-95 cursor-pointer"
          >
            <Building2 size={16} className="text-on-primary" />
            <span>Create New Library Account</span>
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-xs font-bold bg-card text-primary-text border border-border">
              SuperAdmin Only
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

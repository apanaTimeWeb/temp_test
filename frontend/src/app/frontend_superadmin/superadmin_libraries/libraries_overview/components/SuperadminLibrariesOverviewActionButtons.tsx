'use client';
/** Responsibility: Renders horizontal non-wrapping live action controls for a library row (links directly to Branches & Features sources of truth). */
import Link from 'next/link';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { Edit2, Eye, ShieldAlert, CheckCircle, MessageSquare, Mail, Building2, Sliders, UserCheck, Copy, Trash2, Download } from 'lucide-react';

interface SuperadminLibrariesOverviewActionButtonsProps {
  library: SuperadminLibrariesLibrary;
  testIdSuffix: string;
  onView: (lib: SuperadminLibrariesLibrary) => void;
  onEdit: (lib: SuperadminLibrariesLibrary) => void;
  onToggleStatus: (id: string) => void;
  onImpersonate?: (lib: SuperadminLibrariesLibrary) => void;
  onDuplicate?: (lib: SuperadminLibrariesLibrary) => void;
  onDelete?: (lib: SuperadminLibrariesLibrary) => void;
  showToast: (msg: string, isErr?: boolean) => void;
}

export default function SuperadminLibrariesOverviewActionButtons({
  library,
  testIdSuffix,
  onView,
  onEdit,
  onToggleStatus,
  onImpersonate,
  onDuplicate,
  onDelete,
  showToast,
}: SuperadminLibrariesOverviewActionButtonsProps) {
  const upperStatus = String(library.status ?? '').toUpperCase();
  const isActive = upperStatus === 'ACTIVE' || upperStatus === 'TRIAL';
  const isExplicitOnly = upperStatus === 'SUSPENDED' || upperStatus === 'DRAFT';

  return (
    <div className="grid grid-cols-5 gap-1.5 w-[184px]">
      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        aria-label={`View ${library.name}`}
        onClick={(e) => { e.stopPropagation(); onView(library); }}
        title="View Library Details"
        data-testid={`superadmin-libraries-libraries-overview-view-library-aria-label-1-${testIdSuffix}`}
      >
        <Eye size={14} strokeWidth={2} />
      </button>

      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-success-bg text-success-text hover:bg-success hover:text-on-primary motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        aria-label={`Edit ${library.name}`}
        onClick={(e) => { e.stopPropagation(); onEdit(library); }}
        title="Edit Library Settings"
        data-testid={`superadmin-libraries-libraries-overview-edit-library-preview-aria-label-2-${testIdSuffix}`}
      >
        <Edit2 size={14} strokeWidth={2} />
      </button>

      <button
        type="button"
        disabled={isExplicitOnly}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shadow-xs motion-safe:active:scale-95 motion-safe:transition-all shrink-0 ${
          isExplicitOnly
            ? 'border-border bg-surface text-text-secondary opacity-50 cursor-not-allowed'
            : isActive
              ? 'border-border bg-danger-bg text-danger-text hover:bg-danger hover:text-on-danger cursor-pointer'
              : 'border-border bg-success-bg text-success-text hover:bg-success hover:text-on-primary cursor-pointer'
        }`}
        aria-label={isExplicitOnly ? `Change ${library.status} status for ${library.name} via Edit Settings` : `Toggle status for ${library.name}`}
        onClick={(e) => { e.stopPropagation(); if (!isExplicitOnly) onToggleStatus(library.id); }}
        title={isExplicitOnly ? `Status "${library.status}" — use Edit Settings to update explicitly` : isActive ? 'Put into Maintenance' : 'Activate Library'}
        data-testid={`superadmin-libraries-libraries-overview-toggle-library-status-preview-aria-label-3-${testIdSuffix}`}
      >
        {isActive ? <ShieldAlert size={14} strokeWidth={2} /> : <CheckCircle size={14} strokeWidth={2} />}
      </button>

      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-success-bg text-success-text hover:bg-success hover:text-on-primary motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        aria-label={`Send WhatsApp to ${library.owner || library.name}`}
        onClick={(e) => {
          e.stopPropagation();
          let digits = (library.phone || '').replace(/\D/g, '');
          if (!digits) {
            showToast(`No phone number registered for "${library.name}".`, true);
            return;
          }
          if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
          const phone = digits.length === 10 ? `91${digits}` : digits;
          const msg = `Hello ${library.owner || 'Admin'}, greetings from Smart Library SaaS SuperAdmin regarding your facility "${library.name}".`;
          const popup = window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
          if (popup) popup.opener = null;
          showToast(`Opened WhatsApp chat for ${library.owner || library.name}`);
        }}
        title="Chat on WhatsApp"
      >
        <MessageSquare size={14} strokeWidth={2} />
      </button>

      {library.email && (
        <a
          href={`mailto:${library.email}?subject=${encodeURIComponent(`Smart Library SaaS - Notice for ${library.name}`)}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-purple-bg text-purple-text hover:opacity-85 motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
          aria-label={`Send email to ${library.owner || library.name}`}
          title="Send Email"
        >
          <Mail size={14} strokeWidth={2} />
        </a>
      )}

      <Link
        href="/superadmin/superadmin_branches/branches_overview"
        onClick={(e) => e.stopPropagation()}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-info-bg text-info-text hover:opacity-85 motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        aria-label={`Manage branches for ${library.name}`}
        title="Manage Branches in Branches Overview"
      >
        <Building2 size={14} strokeWidth={2} />
      </Link>

      <Link
        href="/superadmin/superadmin_features/features_overview"
        onClick={(e) => e.stopPropagation()}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-purple-bg text-purple-text hover:opacity-85 motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        aria-label={`Manage feature overrides for ${library.name}`}
        title="Manage Feature Entitlements & Overrides"
      >
        <Sliders size={14} strokeWidth={2} />
      </Link>

      <Link
        href={`/superadmin/superadmin_data/data_export_management?scope=TENANT&libraryId=${encodeURIComponent(library.id)}`}
        onClick={(e) => e.stopPropagation()}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-info-bg text-info-text hover:opacity-85 motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        aria-label={`Export data as Excel for ${library.name}`}
        title="Export Library Data (Excel / ZIP)"
        data-testid={`superadmin-libraries-libraries-overview-export-data-${testIdSuffix}`}
      >
        <Download size={14} strokeWidth={2} />
      </Link>

      {onImpersonate && (
        <button
          type="button"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
          onClick={(e) => { e.stopPropagation(); onImpersonate(library); }}
          title="Login as Library Admin (Impersonate)"
        >
          <UserCheck size={14} strokeWidth={2} />
        </button>
      )}

      {onDuplicate && (
        <button
          type="button"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
          onClick={(e) => { e.stopPropagation(); onDuplicate(library); }}
          title="Duplicate Library Configuration"
        >
          <Copy size={14} strokeWidth={2} />
        </button>
      )}

      {onDelete && (
        <button
          type="button"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-danger-bg text-danger-text hover:bg-danger hover:text-on-danger motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
          aria-label={`Delete ${library.name}`}
          onClick={(e) => { e.stopPropagation(); onDelete(library); }}
          title="Delete Library"
          data-testid={`superadmin-libraries-libraries-overview-delete-library-${testIdSuffix}`}
        >
          <Trash2 size={14} strokeWidth={2} />
        </button>
      )}
    </div>
  );
}

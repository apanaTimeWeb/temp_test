'use client';
/** Responsibility: Renders horizontal non-wrapping action controls for a library row with tooltips and test-ids. */
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { Edit2, Eye, ShieldAlert, CheckCircle, MessageSquare, Mail, Building2, Sliders, KeyRound, UserCheck, Copy, Trash2 } from 'lucide-react';

interface SuperadminLibrariesOverviewActionButtonsProps {
  library: SuperadminLibrariesLibrary;
  testIdSuffix: string;
  onView: (lib: SuperadminLibrariesLibrary) => void;
  onEdit: (lib: SuperadminLibrariesLibrary) => void;
  onToggleStatus: (id: string) => void;
  onManageBranches: (lib: SuperadminLibrariesLibrary) => void;
  onConfigureModules: (lib: SuperadminLibrariesLibrary) => void;
  onToggleAdminPanel: (id: string) => void;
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
  onManageBranches,
  onConfigureModules,
  onToggleAdminPanel,
  onImpersonate,
  onDuplicate,
  onDelete,
  showToast,
}: SuperadminLibrariesOverviewActionButtonsProps) {
  const isActive = String(library.status ?? '').toUpperCase() === 'ACTIVE';
  const isAdminOn = library.adminPanelEnabled ?? true;

  return (
    <div className="grid grid-cols-5 gap-1.5 w-[184px]">
      {/* 1. View Details */}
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

      {/* 2. Edit Settings */}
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

      {/* 3. Status Toggle (Active / Maintenance) */}
      <button
        type="button"
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shadow-xs motion-safe:active:scale-95 cursor-pointer motion-safe:transition-all shrink-0 ${
          isActive
            ? 'border-border bg-danger-bg text-danger-text hover:bg-danger hover:text-on-danger'
            : 'border-border bg-success-bg text-success-text hover:bg-success hover:text-on-primary'
        }`}
        aria-label={`Toggle status for ${library.name}`}
        onClick={(e) => { e.stopPropagation(); onToggleStatus(library.id); }}
        title={isActive ? 'Put into Maintenance' : 'Activate Library'}
        data-testid={`superadmin-libraries-libraries-overview-toggle-library-status-preview-aria-label-3-${testIdSuffix}`}
      >
        {isActive ? <ShieldAlert size={14} strokeWidth={2} /> : <CheckCircle size={14} strokeWidth={2} />}
      </button>

      {/* 4. WhatsApp Quick Connect */}
      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-success-bg text-success-text hover:bg-success hover:text-on-primary motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        aria-label={`Send WhatsApp to ${library.owner}`}
        onClick={(e) => {
          e.stopPropagation();
          const raw = library.phone || '';
          let digits = raw.replace(/\D/g, '');
          if (!digits) {
            showToast(`No phone number registered for "${library.name}".`, true);
            return;
          }
          if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
          const phone = digits.length === 10 ? `91${digits}` : digits;
          const msg = `Hello ${library.owner}, greetings from Smart Library SaaS SuperAdmin regarding your facility "${library.name}".`;
          const popup = window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
          if (popup) popup.opener = null;
          showToast(`Opened WhatsApp chat for ${library.owner}`);
        }}
        title="Chat on WhatsApp"
      >
        <MessageSquare size={14} strokeWidth={2} />
      </button>

      {/* 5. Email */}
      {library.email && (
        <a
          href={`mailto:${library.email}?subject=${encodeURIComponent(`Smart Library SaaS - Notice for ${library.name}`)}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-purple-bg text-purple-text hover:opacity-85 motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
          aria-label={`Send email to ${library.owner}`}
          title="Send Email"
        >
          <Mail size={14} strokeWidth={2} />
        </a>
      )}

      

      {/* 7. Manage Branches */}
      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-info-bg text-info-text hover:opacity-85 motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        onClick={(e) => { e.stopPropagation(); onManageBranches(library); }}
        title="Manage Branches"
      >
        <Building2 size={14} strokeWidth={2} />
      </button>

      {/* 8. Configure Manager Modules */}
      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-purple-bg text-purple-text hover:opacity-85 motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        onClick={(e) => { e.stopPropagation(); onConfigureModules(library); }}
        title="Configure Manager Modules"
      >
        <Sliders size={14} strokeWidth={2} />
      </button>

      {/* 9. Admin Panel Master Switch */}
      <button
        type="button"
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border motion-safe:transition-all shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0 ${
          isAdminOn
            ? 'border-border bg-success-bg text-success-text hover:bg-success hover:text-on-primary'
            : 'border-border bg-warning-bg text-warning-text hover:opacity-85'
        }`}
        onClick={(e) => { e.stopPropagation(); onToggleAdminPanel(library.id); }}
        title={isAdminOn ? 'Turn Admin Panel OFF (Manager Only)' : 'Turn Admin Panel ON'}
      >
        <KeyRound size={14} strokeWidth={2} />
      </button>

      {/* 10. Login as Library Admin (Impersonate) */}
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

      {/* 11. Duplicate Library Configuration */}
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

      {/* 12. Soft-Delete Library */}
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

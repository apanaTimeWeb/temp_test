'use client';
// RESPONSIBILITY: Center modal for viewing audited library contact metadata and saving live profile updates via PUT /directory/:id/settings (< 300L).
import { useSuperadminLibrariesOverviewValidationMessage } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewValidationMessage';
import { useSuperadminLibrariesOverviewPanelOrg } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewPanelOrg';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MapPin, Edit2, X, CheckCircle, ShieldAlert, Eye, Building2 } from 'lucide-react';
import type { SuperadminLibrariesPanelProps, SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { SUPERADMIN_LIBRARIES_EDIT_SCHEMA, type SuperadminLibrariesEditFormValues } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema';
import { useTranslations } from 'next-intl';
import { useSuperadminLibrariesOverviewUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewUnsavedChangesGuard';
import SuperadminLibrariesOverviewPanelEditForm from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPanelEditForm';
import SuperadminLibrariesOverviewPanelViewContent from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPanelViewContent';
import { ModalPortal } from '@/components/ui/ModalPortal';

function cityOnly(lib: SuperadminLibrariesLibrary): string {
  return (lib.city?.trim() || lib.location.split(',')[0]?.trim() || '');
}

export default function SuperadminLibrariesOverviewPanel({ lib, mode, onClose, onSave, onSuspend }: SuperadminLibrariesPanelProps) {
  const t = useTranslations('SUPERADMIN_LIBRARIES');
  const translateValidationMessage = useSuperadminLibrariesOverviewValidationMessage();
  const [editing, setEditing] = useState(mode === 'edit');
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const { orgLoading, orgError, orgOverlay, setOrgOverlay } = useSuperadminLibrariesOverviewPanelOrg(lib.id);
  const panelRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const effectiveLib = useMemo<SuperadminLibrariesLibrary>(
    () => (orgOverlay ? { ...lib, ...orgOverlay } : lib),
    [lib, orgOverlay],
  );

  const formDefaults = useCallback((source: SuperadminLibrariesLibrary): SuperadminLibrariesEditFormValues => ({
    name: source.name,
    owner: source.owner,
    email: source.email,
    phone: source.phone,
    gstNumber: source.gstNumber,
    location: cityOnly(source),
    plan: source.plan,
  }), []);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm<SuperadminLibrariesEditFormValues>({
    resolver: zodResolver(SUPERADMIN_LIBRARIES_EDIT_SCHEMA),
    defaultValues: formDefaults(effectiveLib),
    mode: 'onBlur',
  });

  const { confirmLeave } = useSuperadminLibrariesOverviewUnsavedChangesGuard(isDirty, t('COPY.UNSAVED_CHANGES_WARNING'));

  const requestClose = useCallback(async () => {
    if (!(await confirmLeave())) return;
    reset(formDefaults(effectiveLib));
    onCloseRef.current();
  }, [confirmLeave, effectiveLib, formDefaults, reset]);

  const requestCancelEdit = useCallback(async () => {
    if (!(await confirmLeave())) return;
    reset(formDefaults(effectiveLib));
    setEditing(false);
  }, [confirmLeave, effectiveLib, formDefaults, reset]);

  useEffect(() => {
    if (!isDirty) reset(formDefaults(effectiveLib));
  }, [effectiveLib, formDefaults, isDirty, reset]);

  useEffect(() => {
    setEditing(mode === 'edit');
    setSaveError('');
    setSaved(false);
  }, [lib.id, mode]);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = window.requestAnimationFrame(() => {
      if (editing) firstInputRef.current?.focus();
      else panelRef.current?.querySelector<HTMLElement>('button:not([disabled])')?.focus();
    });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (event.defaultPrevented) return;
        event.preventDefault();
        void requestClose();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const elements = Array.from<HTMLElement>(panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ));
      if (!elements.length) { event.preventDefault(); panelRef.current.focus(); return; }
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [editing, requestClose]);

  const submitChanges = handleSubmit(async (values) => {
    setSaveError('');
    try {
      const nextCity = values.location.trim();
      await onSave({
        ...effectiveLib,
        name: values.name.trim(),
        owner: values.owner.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        gstNumber: values.gstNumber.trim(),
        city: nextCity,
        location: effectiveLib.state ? `${nextCity}, ${effectiveLib.state}` : nextCity,
        plan: effectiveLib.plan,
      });
      setOrgOverlay((prev) => ({
        ...(prev ?? {}),
        owner: values.owner.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        gstNumber: values.gstNumber.trim(),
      }));
      setSaved(true);
      setEditing(false);
    } catch (caught: unknown) {
      const rec = caught as { statusCode?: unknown; errorCode?: unknown } | null;
      const tag = [
        typeof rec?.statusCode === 'number' ? String(rec.statusCode) : '',
        typeof rec?.errorCode === 'string' && rec.errorCode.trim() ? rec.errorCode.trim() : '',
      ].filter(Boolean).join(' · ');
      setSaveError(tag ? `Failed to save library settings (${tag}).` : 'Failed to save library settings. Please check your inputs and try again.');
    }
  });

  const toggleStatus = async () => {
    setSaveError('');
    try {
      await onSuspend(lib.id);
    } catch {
      setSaveError('Failed to update library status. Please try again.');
    }
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-overlay-backdrop backdrop-blur-sm"
      onMouseDown={(event) => { if (event.target === event.currentTarget) void requestClose(); }}
    >
      <div
        ref={panelRef}
        className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl border border-border bg-card text-text-primary shadow-dialog overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-libraries-panel-title"
        aria-describedby="superadmin-libraries-panel-description"
        tabIndex={-1}
      >
        <div className="flex items-center justify-between gap-4 p-4 sm:p-6 bg-surface border-b border-border shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-subtle border border-border text-primary-text shrink-0">
              <Building2 size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-subtle text-primary-text border border-border">
                  Facility Details
                </span>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border border-border ${
                  effectiveLib.status === 'Active' ? 'bg-success-bg text-success-text' : effectiveLib.status === 'Trial' ? 'bg-info-bg text-info-text' : effectiveLib.status === 'Suspended' ? 'bg-danger-bg text-danger-text' : effectiveLib.status === 'Draft' ? 'bg-surface text-text-secondary' : 'bg-warning-bg text-warning-text'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${effectiveLib.status === 'Active' ? 'bg-success motion-safe:animate-pulse' : effectiveLib.status === 'Trial' ? 'bg-info' : effectiveLib.status === 'Suspended' ? 'bg-danger' : effectiveLib.status === 'Draft' ? 'bg-text-secondary' : 'bg-warning'}`} />
                  {effectiveLib.status}
                </span>
              </div>
              <h2 id="superadmin-libraries-panel-title" className="text-xl font-extrabold text-text-primary tracking-tight truncate">
                {effectiveLib.name}
              </h2>
              <p className="text-xs text-text-secondary flex items-center gap-1.5 mt-0.5">
                <MapPin size={14} className="text-primary-text shrink-0" aria-hidden="true" />
                <span className="truncate">{effectiveLib.location}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!editing ? (
              <button
                type="button"
                aria-label={t('COPY.EDIT_LIBRARY_DETAILS_IN_PREVIEW')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-primary-subtle text-xs font-semibold text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all cursor-pointer"
                onClick={() => setEditing(true)}
                title="Edit details"
                data-testid="superadmin-libraries-libraries-edit-library-details-in-preview-1"
              >
                <Edit2 size={14} aria-hidden="true" />
                <span className="hidden sm:inline">Edit</span>
              </button>
            ) : (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
                onClick={() => void requestCancelEdit()}
                title="Switch to Overview"
              >
                <Eye size={14} aria-hidden="true" />
                <span className="hidden sm:inline">View</span>
              </button>
            )}
            <button
              type="button"
              aria-label={t('COPY.CLOSE_LIBRARY_DETAILS')}
              className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
              onClick={() => void requestClose()}
              title="Close drawer"
              data-testid="superadmin-libraries-libraries-close-library-details-2"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex items-center border-b border-border bg-card px-4 sm:px-6 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className={`inline-flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 motion-safe:transition-all cursor-pointer whitespace-nowrap ${
              !editing ? 'border-border-focus text-primary-text' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <Eye size={14} /><span>Facility Overview</span>
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={`inline-flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 motion-safe:transition-all cursor-pointer whitespace-nowrap ${
              editing ? 'border-border-focus text-primary-text' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <Edit2 size={14} /><span>Edit Settings</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-card">
          <p id="superadmin-libraries-panel-description" className="text-xs text-text-secondary leading-relaxed">Updates sync directly to the live PostgreSQL platform directory.</p>
          {orgError && <p className="text-xs font-semibold text-warning-text bg-warning-bg p-3 rounded-xl border border-border" role="alert">{orgError}</p>}
          {saveError && <p className="text-xs font-semibold text-danger-text bg-danger-bg p-3 rounded-xl border border-border" role="alert">{saveError}</p>}
          {editing ? (
            <SuperadminLibrariesOverviewPanelEditForm register={register} errors={errors} isSubmitting={isSubmitting} saved={saved} planName={effectiveLib.plan} firstInputRef={firstInputRef} translateValidationMessage={translateValidationMessage} onCancel={() => void requestCancelEdit()} onSubmit={submitChanges} />
          ) : (
            <SuperadminLibrariesOverviewPanelViewContent lib={effectiveLib} orgLoading={orgLoading} />
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 sm:p-5 bg-surface border-t border-border shrink-0">
          {(() => {
            const isOperational = effectiveLib.status === 'Active' || effectiveLib.status === 'Trial';
            return (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl motion-safe:transition-all border border-border cursor-pointer ${isOperational ? 'text-danger-text bg-danger-bg hover:opacity-90' : 'text-success-text bg-success-bg hover:opacity-90'}`}
                  onClick={() => void toggleStatus()}
                  data-testid="superadmin-libraries-libraries-toggle-status-in-preview-currently-12"
                >
                  {isOperational ? <ShieldAlert size={14} className="text-danger-text" /> : <CheckCircle size={14} className="text-success-text" />}
                  <span>Toggle Status ({effectiveLib.status})</span>
                </button>
              </div>
            );
          })()}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button type="button" onClick={() => void requestClose()} className="px-4 py-2.5 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer">Close</button>
          </div>
        </div>
      </div>
    </div></ModalPortal>
  );
}

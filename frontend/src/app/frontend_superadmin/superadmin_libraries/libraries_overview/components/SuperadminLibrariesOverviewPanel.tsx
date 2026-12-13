'use client';
/** Responsibility: Superadmin Libraries Center Modal; renders library view/edit details modal popup with solid opaque colors, rich cards, icons, and action controls. */
import { useSuperadminLibrariesOverviewValidationMessage } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewValidationMessage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  MapPin, Edit2, X, CheckCircle, ShieldAlert,
  Eye, Building2
} from 'lucide-react';
import type { SuperadminLibrariesPanelProps, SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { SUPERADMIN_LIBRARIES_EDIT_SCHEMA, type SuperadminLibrariesEditFormValues } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema';
import { useTranslations } from 'next-intl';
import { useSuperadminLibrariesOverviewUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewUnsavedChangesGuard';
import SuperadminLibrariesOverviewPanelEditForm from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPanelEditForm';
import SuperadminLibrariesOverviewPanelViewContent from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPanelViewContent';

/**
 * Accessible, solid, non-transparent center modal popup for library details & configuration.
 */
export default function SuperadminLibrariesOverviewPanel({ lib, mode, onClose, onSave, onSuspend }: SuperadminLibrariesPanelProps) {
  const t = useTranslations('SUPERADMIN_LIBRARIES');
  const translateValidationMessage = useSuperadminLibrariesOverviewValidationMessage();
  const [editing, setEditing] = useState(mode === 'edit');
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm<SuperadminLibrariesEditFormValues>({
    resolver: zodResolver(SUPERADMIN_LIBRARIES_EDIT_SCHEMA),
    defaultValues: {
      name: lib.name,
      owner: lib.owner,
      email: lib.email,
      phone: lib.phone,
      gstNumber: lib.gstNumber,
      location: lib.location,
      plan: lib.plan,
    },
    mode: 'onBlur',
  });

  const { confirmLeave } = useSuperadminLibrariesOverviewUnsavedChangesGuard(isDirty, t('COPY.UNSAVED_CHANGES_WARNING'));

  const requestClose = useCallback(async () => {
    if (!(await confirmLeave())) return;
    reset({ name: lib.name, owner: lib.owner, email: lib.email, phone: lib.phone, gstNumber: lib.gstNumber, location: lib.location, plan: lib.plan });
    onCloseRef.current();
  }, [confirmLeave, lib, reset]);

  const requestCancelEdit = useCallback(async () => {
    if (!(await confirmLeave())) return;
    reset({ name: lib.name, owner: lib.owner, email: lib.email, phone: lib.phone, gstNumber: lib.gstNumber, location: lib.location, plan: lib.plan });
    setEditing(false);
  }, [confirmLeave, lib, reset]);

  useEffect(() => {
    reset({
      name: lib.name,
      owner: lib.owner,
      email: lib.email,
      phone: lib.phone,
      gstNumber: lib.gstNumber,
      location: lib.location,
      plan: lib.plan,
    });
    setEditing(mode === 'edit');
    setSaveError('');
  }, [lib, mode, reset]);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = window.requestAnimationFrame(() => {
      if (editing) firstInputRef.current?.focus();
      else panelRef.current?.querySelector<HTMLElement>('button:not([disabled])')?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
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

  const savePreview = handleSubmit(async (values) => {
    setSaveError('');
    try {
      await onSave({ ...lib, ...values, plan: values.plan as SuperadminLibrariesLibrary['plan'] });
      setSaved(true);
      setEditing(false);
    } catch {
      setSaveError('The sample changes could not be applied. No server data was changed.');
    }
  });

  const toggleStatus = async () => {
    setSaveError('');
    try {
      await onSuspend(lib.id);
    } catch {
      setSaveError('The sample status could not be changed. No server data was changed.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-overlay-backdrop backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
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
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 p-4 sm:p-6 bg-surface border-b border-border shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-subtle border border-border text-primary-text shrink-0">
              <Building2 size={22} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-subtle text-primary-text border border-border">
                  Facility Details
                </span>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border border-border ${
                  lib.status === 'Active'
                    ? 'bg-success-bg text-success-text'
                    : 'bg-warning-bg text-warning-text'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${lib.status === 'Active' ? 'bg-success motion-safe:animate-pulse' : 'bg-warning-text'}`} />
                  {lib.status}
                </span>
              </div>
              <h2 id="superadmin-libraries-panel-title" className="text-xl font-extrabold text-text-primary tracking-tight truncate">
                {lib.name}
              </h2>
              <p className="text-xs text-text-secondary flex items-center gap-1.5 mt-0.5">
                <MapPin size={12} className="text-primary-text shrink-0" aria-hidden="true" />
                <span className="truncate">{lib.location}</span>
              </p>
            </div>
          </div>

          {/* Header Right Action Buttons */}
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
                <Edit2 size={13} aria-hidden="true" />
                <span className="hidden sm:inline">Edit</span>
              </button>
            ) : (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
                onClick={requestCancelEdit}
                title="Switch to Overview"
              >
                <Eye size={13} aria-hidden="true" />
                <span className="hidden sm:inline">View</span>
              </button>
            )}
            <button
              type="button"
              aria-label={t('COPY.CLOSE_LIBRARY_DETAILS')}
              className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
              onClick={requestClose}
              title="Close drawer"
              data-testid="superadmin-libraries-libraries-close-library-details-2"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex items-center border-b border-border bg-card px-4 sm:px-6 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className={`inline-flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 motion-safe:transition-all cursor-pointer whitespace-nowrap ${
              !editing
                ? 'border-border-focus text-primary-text'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <Eye size={14} />
            <span>Facility Overview</span>
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={`inline-flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 motion-safe:transition-all cursor-pointer whitespace-nowrap ${
              editing
                ? 'border-border-focus text-primary-text'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <Edit2 size={14} />
            <span>Edit Settings</span>
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-card">
          <p id="superadmin-libraries-panel-description" className="text-xs text-text-secondary leading-relaxed">
            {t('COPY.SAMPLE_FIXTURE_ONLY_EDITING_AND_STATUS_CHANGES_REMAIN_LOCAL_TO_THIS_PAGE_AND_ARE_NOT_SENT_TO_A_SERVER')}
          </p>

          {saveError && (
            <p className="text-xs font-semibold text-danger-text bg-danger-bg p-3 rounded-xl border border-border" role="alert">
              {saveError}
            </p>
          )}

          {editing ? (
            <SuperadminLibrariesOverviewPanelEditForm
              register={register}
              errors={errors}
              isSubmitting={isSubmitting}
              saved={saved}
              firstInputRef={firstInputRef}
              translateValidationMessage={translateValidationMessage}
              onCancel={requestCancelEdit}
              onSubmit={savePreview}
            />
          ) : (
            <SuperadminLibrariesOverviewPanelViewContent lib={lib} />
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 sm:p-5 bg-surface border-t border-border shrink-0">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl motion-safe:transition-all border border-border cursor-pointer ${
                lib.status === 'Active'
                  ? 'text-danger-text bg-danger-bg hover:opacity-90'
                  : 'text-success-text bg-success-bg hover:opacity-90'
              }`}
              onClick={toggleStatus}
              data-testid="superadmin-libraries-libraries-toggle-status-in-preview-currently-12"
            >
              {lib.status === 'Active' ? <ShieldAlert size={14} className="text-danger-text" /> : <CheckCircle size={14} className="text-success-text" />}
              <span>{t('COPY.TOGGLE_STATUS_IN_PREVIEW_CURRENTLY')} ({lib.status === 'Active' ? t('COPY.ACTIVE') : t('COPY.MAINTENANCE')})</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={requestClose}
              className="px-4 py-2.5 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

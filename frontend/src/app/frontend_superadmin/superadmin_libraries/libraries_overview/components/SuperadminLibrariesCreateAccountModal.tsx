'use client';
// RESPONSIBILITY: Superadmin Create Library Account modal orchestrating Org, Admin, live DB Plan Picker, and real backend creation with error retention.
// FLOW: SuperadminLibrariesOverviewPageClient -> SuperadminLibrariesCreateAccountModal -> onLibraryCreated -> backend receipt
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, ChevronLeft, ChevronRight, Layers, ShieldCheck, UserCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { scrollAndFocusElement } from '@/lib/formValidationFocus';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { useSuperadminLibrariesOverviewConfirm } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewConfirm';
import SuperadminLibrariesCreateStepOrganization from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateStepOrganization';
import SuperadminLibrariesCreateStepAdmin from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateStepAdmin';
import SuperadminLibrariesCreateStepPlanPicker from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateStepPlanPicker';
import SuperadminLibrariesCreateStepProvisioning from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateStepProvisioning';
import {
  INITIAL_ADMIN_STATE,
  INITIAL_ORG_STATE,
  INITIAL_PLAN_SELECTION_STATE,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/constants/SuperadminLibrariesCreateAccountConstants';
import type {
  LibraryMainAdminAccount,
  LibraryOrganizationDetails,
  LibraryPlanOption,
  LibraryPlanSelectionState,
  LibraryProvisioningResult,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';
import { formatLibrariesOverviewError } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewError';

interface CreateAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLibraryCreated: (
    org: LibraryOrganizationDetails,
    admin: LibraryMainAdminAccount,
    planSelection: LibraryPlanSelectionState,
    selectedPlan: LibraryPlanOption | null,
  ) => Promise<LibraryProvisioningResult>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SuperadminLibrariesCreateAccountModal({
  isOpen,
  onClose,
  onLibraryCreated,
}: CreateAccountModalProps) {
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isExecuting, setIsExecuting] = useState(false);
  const [org, setOrg] = useState<LibraryOrganizationDetails>(INITIAL_ORG_STATE);
  const [admin, setAdmin] = useState<LibraryMainAdminAccount>(INITIAL_ADMIN_STATE);
  const [planSelection, setPlanSelection] = useState<LibraryPlanSelectionState>(INITIAL_PLAN_SELECTION_STATE);
  const [selectedPlan, setSelectedPlan] = useState<LibraryPlanOption | null>(null);
  const [provisioningResult, setProvisioningResult] = useState<LibraryProvisioningResult | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const confirmAction = useSuperadminLibrariesOverviewConfirm();
  useEffect(() => { setMounted(true); }, []);
  useModalScrollLock(Boolean(isOpen && mounted));

  const hasUnsavedChanges = useMemo(() => {
    if (provisioningResult) return false;
    return (
      org.libraryName.trim() !== '' ||
      org.legalBusinessName.trim() !== '' ||
      org.ownerName.trim() !== '' ||
      org.contactNumber.trim() !== '' ||
      org.emailAddress.trim() !== '' ||
      org.address.trim() !== '' ||
      org.city.trim() !== '' ||
      org.state.trim() !== '' ||
      org.pincode.trim() !== '' ||
      (org.taxRegistrationNumber ?? '').trim() !== '' ||
      (org.website ?? '').trim() !== '' ||
      admin.adminName.trim() !== '' ||
      admin.adminEmail.trim() !== '' ||
      admin.mobileNumber.trim() !== '' ||
      (admin.tempPassword ?? '').trim() !== '' ||
      planSelection.planId !== ''
    );
  }, [admin, org, planSelection.planId, provisioningResult]);

  const forceClose = useCallback(() => {
    setStep(1);
    setOrg(INITIAL_ORG_STATE);
    setAdmin(INITIAL_ADMIN_STATE);
    setPlanSelection(INITIAL_PLAN_SELECTION_STATE);
    setSelectedPlan(null);
    setProvisioningResult(null);
    setStepError(null);
    setSubmitError(null);
    onClose();
  }, [onClose]);

  const handleClose = useCallback(async () => {
    if (isExecuting) return;
    if (hasUnsavedChanges) {
      const ok = await confirmAction(
        'You have unsaved details in the New Library form. Discard changes and close?',
        {
          title: 'Discard Unsaved Library Details?',
          confirmLabel: 'Discard & Close',
          cancelLabel: 'Keep Editing',
          destructive: true,
        },
      );
      if (!ok) return;
    }
    forceClose();
  }, [confirmAction, forceClose, hasUnsavedChanges, isExecuting]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (document.querySelector('dialog[data-superadmin-confirm][open]')) return;
      void handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, handleClose]);

  if (!isOpen || !mounted) return null;

  const focusField = (elementId: string, message: string) => {
    setStepError(message);
    toast.error(message, { id: 'superadmin-create-library-step-error' });
    const target = document.getElementById(elementId);
    if (target) {
      target.setAttribute('aria-invalid', 'true');
      scrollAndFocusElement(target);
    }
  };

  const handleContinue = () => {
    if (step === 1) {
      if (org.libraryName.trim().length < 2) {
        focusField('create-lib-name', 'Please enter a Library Name (min 2 characters).');
        return;
      }
      if (org.city.trim().length < 2) {
        focusField('create-lib-city', 'Please enter the Library City (min 2 characters).');
        return;
      }
      if (org.emailAddress.trim() && !EMAIL_RE.test(org.emailAddress.trim())) {
        focusField('create-lib-email', 'Please enter a valid Official Email Address.');
        return;
      }
      if (org.website?.trim() && !/^https:\/\/[^\s]+$/i.test(org.website.trim())) {
        focusField('create-lib-website', 'Website URL must start with https://');
        return;
      }
    } else if (step === 2) {
      if (!admin.adminName.trim()) {
        focusField('create-admin-name', 'Please enter the Main Admin Full Name.');
        return;
      }
      if (!EMAIL_RE.test(admin.adminEmail.trim())) {
        focusField('create-admin-email', 'Please enter a valid Admin Login Email.');
        return;
      }
      if (admin.tempPassword && admin.tempPassword.trim().length > 0 && admin.tempPassword.trim().length < 12) {
        focusField('create-admin-password', 'Temporary password must be at least 12 characters.');
        return;
      }
    } else if (step === 3 && !planSelection.planId) {
      focusField('create-plan-picker-list', 'Please select an active SaaS plan before continuing.');
      return;
    }
    setStepError(null);
    setSubmitError(null);
    setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
  };

  const handleExecute = async () => {
    setIsExecuting(true);
    setSubmitError(null);
    try {
      const receipt = await onLibraryCreated(org, admin, planSelection, selectedPlan);
      setProvisioningResult(receipt);
    } catch (err) {
      setSubmitError(formatLibrariesOverviewError(err, 'Library create nahi ho saki. Apni details check karke dobara try karein.'));
    } finally {
      setIsExecuting(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-md p-3 sm:p-4 md:p-6 overflow-hidden motion-safe:animate-in fade-in motion-safe:duration-200"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !hasUnsavedChanges) void handleClose(); }}
    >
      <div
        className="relative w-full max-w-4xl rounded-2xl border border-border bg-card shadow-dialog text-text-primary max-h-[90vh] overflow-hidden flex flex-col motion-safe:animate-in zoom-in-95 motion-safe:duration-200 ease-out"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-border bg-surface flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-primary-subtle border border-border text-primary-text shrink-0">
              <Building2 size={18} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-text-primary">Create New Library Account (SuperAdmin Only)</h2>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-success-bg text-success-text border border-border">
                  LIVE DB
                </span>
              </div>
              <p className="text-xs text-text-secondary">Organization metadata, Main Admin login, and live SaaS plan assignment</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleClose()}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0 min-h-11 min-w-11 flex items-center justify-center"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {!provisioningResult && (
          <div className="px-4 sm:px-5 py-3 border-b border-border bg-surface flex items-center justify-between gap-2 overflow-x-auto text-xs shrink-0">
            <div className={`flex items-center gap-2 whitespace-nowrap ${step >= 1 ? 'text-primary-text font-bold' : 'text-text-secondary'}`}>
              <Building2 size={18} strokeWidth={2} />
              <span>A. Organization</span>
            </div>
            <span className="text-text-secondary">→</span>
            <div className={`flex items-center gap-2 whitespace-nowrap ${step >= 2 ? 'text-purple-text font-bold' : 'text-text-secondary'}`}>
              <UserCheck size={18} strokeWidth={2} />
              <span>B. Main Admin</span>
            </div>
            <span className="text-text-secondary">→</span>
            <div className={`flex items-center gap-2 whitespace-nowrap ${step >= 3 ? 'text-info-text font-bold' : 'text-text-secondary'}`}>
              <Layers size={18} strokeWidth={2} />
              <span>C. Plan & Modules</span>
            </div>
            <span className="text-text-secondary">→</span>
            <div className={`flex items-center gap-2 whitespace-nowrap ${step === 4 ? 'text-success-text font-bold' : 'text-text-secondary'}`}>
              <ShieldCheck size={18} strokeWidth={2} />
              <span>D. Review & Create</span>
            </div>
          </div>
        )}

        <div className="p-5 sm:p-6 overflow-y-auto flex-1 scrollbar-thin">
          {stepError && (
            <div role="alert" className="mb-4 rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger-text">
              {stepError}
            </div>
          )}
          {step === 1 && (
            <SuperadminLibrariesCreateStepOrganization
              data={org}
              onChange={(next) => { setOrg(next); if (stepError) setStepError(null); }}
            />
          )}
          {step === 2 && (
            <SuperadminLibrariesCreateStepAdmin
              data={admin}
              onChange={(next) => { setAdmin(next); if (stepError) setStepError(null); }}
              defaultEmail={org.emailAddress}
              defaultOwner={org.ownerName}
            />
          )}
          {step === 3 && (
            <SuperadminLibrariesCreateStepPlanPicker
              selection={planSelection}
              onChange={(next, plan) => {
                setPlanSelection(next);
                setSelectedPlan(plan);
                if (stepError) setStepError(null);
              }}
            />
          )}
          {step === 4 && (
            <SuperadminLibrariesCreateStepProvisioning
              organization={org}
              admin={admin}
              planSelection={planSelection}
              selectedPlan={selectedPlan}
              provisioningResult={provisioningResult}
              isExecuting={isExecuting}
              submitError={submitError}
              onExecuteProvisioning={() => void handleExecute()}
              onDone={forceClose}
            />
          )}
        </div>

        {!provisioningResult && (
          <div className="p-4 border-t border-border bg-surface flex flex-wrap items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-30 disabled:pointer-events-none motion-safe:transition-colors cursor-pointer min-h-11"
            >
              <ChevronLeft size={18} strokeWidth={2} />
              <span>Previous</span>
            </button>
            <span className="text-xs text-text-secondary font-medium">Step {step} of 4</span>
            {step < 4 ? (
              <button
                type="button"
                onClick={handleContinue}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-colors cursor-pointer min-h-11"
              >
                <span>Continue</span>
                <ChevronRight size={18} strokeWidth={2} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleClose()}
                className="px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer min-h-11"
              >
                Cancel
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

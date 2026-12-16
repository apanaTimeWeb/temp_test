'use client';
// RESPONSIBILITY: Renders the libraries_onboarding_setup wizard route UI; delegates state/API to useSuperadminLibrariesOnboardingSetupWizard.
import { formatSuperadminSetupWizardMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/utils/SuperadminLibrariesOnboardingSetupFormatters';
import {
  ChevronRight, ChevronLeft, Rocket, Building2, Clock, Armchair, CreditCard, CheckCircle,
} from 'lucide-react';
import { SUPERADMIN_SETUP_WIZARD_STEPS as STEPS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/constants/SuperadminLibrariesOnboardingSetupConstants';
import SuperadminLibrariesOnboardingSetupStep1Form from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/components/SuperadminLibrariesOnboardingSetupStep1Form';
import SuperadminLibrariesOnboardingSetupStep2Form from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/components/SuperadminLibrariesOnboardingSetupStep2Form';
import SuperadminLibrariesOnboardingSetupStep3Form from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/components/SuperadminLibrariesOnboardingSetupStep3Form';
import SuperadminLibrariesOnboardingSetupStep4Form from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/components/SuperadminLibrariesOnboardingSetupStep4Form';
import SuperadminSetupWizardOverviewSkipModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/components/SuperadminLibrariesOnboardingSetupSkipModal';
import SuperadminLibrariesOnboardingSetupStepper from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/components/SuperadminLibrariesOnboardingSetupStepper';
import SuperadminLibrariesOnboardingSetupListSkeleton from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/components/SuperadminLibrariesOnboardingSetupListSkeleton';
import { useTranslations, useLocale } from 'next-intl';
import { useSuperadminLibrariesOnboardingSetupWizard } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/hooks/useSuperadminLibrariesOnboardingSetupWizard';

export default function SuperadminLibrariesOnboardingSetupPageClient() {
  const tCopy = useTranslations('SUPERADMIN_SETUP_WIZARD');
  const locale = useLocale();
  const {
    step, setStep, progress, isHydrating, isSavingStep,
    branch, setBranch, shifts, setShifts, seats, setSeats, plans, setPlans,
    launchNotice, isLaunching, showSkipModal, openSkipModal, closeSkipModal,
    setHasUnsavedChanges, handleWizardDirtyChange, nextStep, prevStep, handleLaunch, handleSkipToDashboard,
  } = useSuperadminLibrariesOnboardingSetupWizard(tCopy('COPY.UNSAVED_CHANGES_WARNING'));

  if (isHydrating) {
    return <SuperadminLibrariesOnboardingSetupListSkeleton />;
  }

  return (
    <div className="sa-wizard-shell w-full max-w-full min-w-0 space-y-6 pb-12">
      <p className="sr-only" role="status">{tCopy("COPY.SETUP_WIZARD_IS_PREVIEW_ONLY_UNTIL_A_VERIFIED_SETUP_PERSISTENCE_API_IS_SUPPLIED")}</p>

      {/* Skip confirmation modal */}
      {showSkipModal && (
        <SuperadminSetupWizardOverviewSkipModal
          onClose={closeSkipModal}
          onConfirm={handleSkipToDashboard}
        />
      )}

      {/* ── HORIZONTAL STEPPER CARD (Directly Above Form) ── */}
      <SuperadminLibrariesOnboardingSetupStepper
        step={step}
        setStep={setStep}
        openSkipModal={openSkipModal}
        tCopy={tCopy}
        progress={progress}
      />

      {/* ── FORM CARD (Directly below Horizontal Stepper) ── */}
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-7 lg:p-8 shadow-card">
        <div className="sa-wizard-step-header pb-4 mb-6 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="sa-wizard-step-label inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-info-bg border border-border text-info-text mb-2">
              {tCopy("COPY.STEP")} {step} {tCopy("COPY.OF")} {STEPS.length}
            </span>
            <h2 className="sa-wizard-step-title text-xl sm:text-2xl font-bold text-text-primary">
              {tCopy(STEPS[step - 1].titleKey)}
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-1">
              {tCopy(STEPS[step - 1].descKey)}
            </p>
          </div>
        </div>

        {/* Step Forms */}
        {step === 1 && <SuperadminLibrariesOnboardingSetupStep1Form initialValues={branch} onDirtyChange={handleWizardDirtyChange} onNext={d => { setBranch(d); setHasUnsavedChanges(true); nextStep({ branch: d }); }} />}
        {step === 2 && <SuperadminLibrariesOnboardingSetupStep2Form initialValues={shifts} onDirtyChange={handleWizardDirtyChange} onNext={d => { setShifts(d); setHasUnsavedChanges(true); nextStep({ shifts: d }); }} />}
        {step === 3 && <SuperadminLibrariesOnboardingSetupStep3Form initialValues={seats} onDirtyChange={handleWizardDirtyChange} onNext={d => { setSeats(d); setHasUnsavedChanges(true); nextStep({ seats: d }); }} />}
        {step === 4 && <SuperadminLibrariesOnboardingSetupStep4Form initialValues={plans} onDirtyChange={handleWizardDirtyChange} onNext={d => { setPlans(d); setHasUnsavedChanges(true); nextStep({ plans: d }); }} />}

        {/* ── Step 5: Launch ── */}
        {step === 5 && (
          <div className="space-y-6">
            <div className="sa-wizard-summary-card rounded-2xl border border-border bg-surface p-6 shadow-card space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-info-bg border border-border text-info-text">
                  <Building2 size={22} />
                </div>
                <div>
                  <h3 className="sa-wizard-summary-title text-xl font-bold text-text-primary">{branch.name}</h3>
                  <p className="sa-wizard-summary-address text-xs sm:text-sm text-text-secondary">
                    {branch.address}, {branch.city}
                  </p>
                </div>
              </div>

              {/* Tenant & Single Admin Identity Banner */}
              <div className="rounded-xl border border-border bg-info-bg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-text-secondary">Tenant / Single Admin Identity:</span>
                  <p className="text-text-primary font-bold">{branch.name} Owner Account</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full font-bold text-xs bg-success-bg text-success-text border border-border">
                    Admin Panel: Enabled
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full font-bold text-xs bg-card text-info-text border border-border">
                    Manager Desk: 8 Modules Active
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-2 border-t border-border">
                <span className="sa-wizard-summary-badge sa-wizard-summary-badge--shifts inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-success-bg border border-border text-success-text">
                  <Clock size={13} className="text-success-text" /> {shifts.shifts.length} {tCopy("COPY.SHIFTS_ADDED")}
                </span>
                <span className="sa-wizard-summary-badge sa-wizard-summary-badge--seats inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-info-bg border border-border text-info-text">
                  <Armchair size={13} className="text-info-text" /> {seats.count} {tCopy("COPY.SEATS_CREATED")}
                </span>
                <span className="sa-wizard-summary-badge sa-wizard-summary-badge--plans inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-bg border border-border text-purple-text">
                  <CreditCard size={13} className="text-purple-text" /> {plans.plans.length} {tCopy("COPY.PLANS_READY")}
                </span>
                {branch.gst && (
                  <span className="sa-wizard-summary-badge sa-wizard-summary-badge--gst inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-warning-bg border border-border text-warning-text">
                    <CheckCircle size={13} className="text-warning-text" /> {tCopy("COPY.GST_ENABLED")}
                  </span>
                )}
              </div>
            </div>

            <div className="sa-wizard-shifts-preview rounded-xl border border-border bg-surface p-4 space-y-2">
              <p className="sa-wizard-preview-section-label text-xs font-semibold uppercase tracking-wider text-text-secondary">{tCopy("COPY.SHIFTS")}</p>
              <div className="flex flex-wrap gap-2">
                {shifts.shifts.map((s) => (
                  <span key={s.name} className="sa-wizard-preview-chip inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-card border border-border text-xs font-medium text-text-primary">
                    <Clock size={12} className="text-success-text" /> {s.name}: {s.start} – {s.end}
                  </span>
                ))}
              </div>
            </div>

            <div className="sa-wizard-plans-preview rounded-xl border border-border bg-surface p-4 space-y-2">
              <p className="sa-wizard-preview-section-label text-xs font-semibold uppercase tracking-wider text-text-secondary">{tCopy("COPY.FEE_PLANS")}</p>
              <div className="flex flex-wrap gap-2">
                {plans.plans.map((pl) => (
                  <span key={pl.name} className="sa-wizard-preview-chip inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-card border border-border text-xs font-medium text-text-primary">
                    <CreditCard size={12} className="text-purple-text" /> {pl.name} · {pl.days}{tCopy("COPY.D")} {formatSuperadminSetupWizardMajorPreviewCurrency(pl.price, 'INR', locale)}
                  </span>
                ))}
              </div>
            </div>

            {launchNotice && <p className="rounded-xl border border-border bg-warning-bg p-3.5 text-xs sm:text-sm text-warning-text" role="alert">{launchNotice}</p>}
            <button
              id="launch-dashboard-btn"
              type="button"
              onClick={() => void handleLaunch()}
              disabled={isLaunching}
              className="sa-wizard-launch-btn w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-sm sm:text-base shadow-card motion-safe:transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="superadmin-setup-wizard-setup-wizard-overview-launch-dashboard-btn-3"
            >
              <Rocket size={20} className="text-on-primary" /> {isLaunching ? 'Launching...' : 'Launch Library Setup'}
            </button>
          </div>
        )}

        {/* ── FOOTER NAV ── */}
        {step !== 5 ? (
          <div className="sa-wizard-footer pt-6 mt-6 border-t border-border flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              id="wizard-back-btn"
              onClick={prevStep}
              disabled={step === 1}
              className="sa-btn-ghost sa-btn-ghost--sm inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-surface text-text-primary hover:bg-surface-hover text-xs sm:text-sm font-semibold motion-safe:transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              data-testid="superadmin-setup-wizard-setup-wizard-overview-wizard-back-btn-4"
            >
              <ChevronLeft size={16} /> {tCopy("COPY.BACK")}
            </button>
            <span className="sa-wizard-footer-step-count text-xs font-semibold text-text-secondary">
              {tCopy("COPY.STEP")} {step} {tCopy("COPY.OF")} {STEPS.length}
            </span>
            <button
              type="submit"
              id="wizard-next-btn"
              form={`step${step}-form`}
              disabled={isSavingStep}
              className="sa-wizard-next-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs sm:text-sm shadow-card motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="superadmin-setup-wizard-setup-wizard-overview-wizard-next-btn-5"
            >
              {isSavingStep ? 'Saving...' : tCopy("COPY.NEXT_STEP")} <ChevronRight size={16} />
            </button>
          </div>
        ) : (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={prevStep}
              className="sa-wizard-back-link text-xs sm:text-sm font-semibold text-info-text hover:opacity-80 motion-safe:transition-opacity cursor-pointer inline-flex items-center gap-1.5"
              data-testid="superadmin-setup-wizard-setup-wizard-overview-back-to-fee-plans-6"
            >
              <ChevronLeft size={15} />
              {tCopy("COPY.BACK_TO_FEE_PLANS")}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

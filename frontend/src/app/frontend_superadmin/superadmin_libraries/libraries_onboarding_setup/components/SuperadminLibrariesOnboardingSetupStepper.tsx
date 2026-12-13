'use client';

import React from 'react';
import {
  BookOpen, Check, SkipForward, Building2, Clock, Armchair, CreditCard, Rocket, Lightbulb,
} from 'lucide-react';
import { SUPERADMIN_SETUP_WIZARD_STEPS as STEPS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/constants/SuperadminLibrariesOnboardingSetupConstants';

const STEP_ICONS = [Building2, Clock, Armchair, CreditCard, Rocket] as const;

interface StepperProps {
  step: number;
  setStep: (step: number) => void;
  openSkipModal: () => void;
  tCopy: (key: string) => string;
  progress: number;
}

export default function SuperadminLibrariesOnboardingSetupStepper({
  step,
  setStep,
  openSkipModal,
  tCopy,
  progress,
}: StepperProps) {
  return (
    <section
      aria-label="Onboarding Progress Stepper"
      className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card"
    >
      {/* Header strip inside stepper */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-bg border border-border text-info-text">
            <BookOpen size={20} className="text-info-text" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold text-text-primary">{tCopy("COPY.SETUP_WIZARD")}</h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text border border-border">
                {tCopy("COPY.STEP")} {step} {tCopy("COPY.OF")} {STEPS.length}
              </span>
            </div>
            <p className="text-xs text-text-secondary">Library Onboarding Pipeline</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            id="skip-setup-btn"
            type="button"
            onClick={openSkipModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface text-xs font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            data-testid="superadmin-setup-wizard-setup-wizard-overview-skip-setup-btn-2"
          >
            <SkipForward size={13} className="text-text-secondary" /> {tCopy("COPY.SKIP_SETUP")}
          </button>
          <button
            id="skip-setup-sidebar-btn"
            type="button"
            onClick={openSkipModal}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-transparent text-xs text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            data-testid="superadmin-setup-wizard-setup-wizard-overview-skip-setup-sidebar-btn-1"
          >
            {tCopy("COPY.SKIP_SETUP_FOR_NOW")}
          </button>
        </div>
      </div>

      {/* Dynamic Progress Track */}
      <div className="mb-5">
        <div className="flex items-center justify-between text-xs text-text-secondary mb-1.5">
          <span className="text-info-text font-medium flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-primary motion-safe:animate-pulse" />
            {tCopy(STEPS[step - 1].titleKey)}
          </span>
          <span className="font-semibold text-text-primary">{Math.round(progress)}% Completed</span>
        </div>
        <div className="h-2 w-full rounded-full bg-surface overflow-hidden p-0.5 border border-border">
          <div
            className={`h-full sa-w-${Math.max(6, Math.min(100, Math.round(progress)))} bg-primary motion-safe:transition-all motion-safe:duration-300 ease-out rounded-full`}
          />
        </div>
        <progress className="sr-only" max={100} value={progress} aria-label={tCopy("COPY.SETUP_WIZARD_COMPLETION")} />
      </div>

      {/* 5-Step Horizontal Grid Stepper */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
        {STEPS.map((s, idx) => {
          const Icon = STEP_ICONS[idx] ?? Building2;
          void Icon;
          const isActive = s.num === step;
          const isDone   = s.num < step;

          return (
            <div
              key={s.num}
              onClick={() => { if (isDone) setStep(s.num); }}
              className={`group relative flex flex-col items-center text-center p-2 sm:p-2.5 rounded-xl motion-safe:transition-all ${
                isDone
                  ? 'cursor-pointer hover:bg-surface-hover'
                  : isActive
                  ? 'bg-info-bg border border-border shadow-card'
                  : 'opacity-50 cursor-default'
              }`}
            >
              {/* Horizontal connector line */}
              {idx < STEPS.length - 1 && (
                <div
                  className={`hidden sm:block absolute top-5 sm:top-6 left-[calc(50%+16px)] sm:left-[calc(50%+20px)] w-[calc(100%-32px)] sm:w-[calc(100%-40px)] h-0.5 z-0 motion-safe:transition-colors ${
                    isDone ? 'bg-success' : 'bg-border'
                  }`}
                  aria-hidden="true"
                />
              )}

              {/* Step Circle Badge */}
              <div
                className={`relative z-10 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full text-xs font-bold motion-safe:transition-all motion-safe:duration-200 ${
                  isDone
                    ? 'bg-success-bg border-2 border-border text-success-text'
                    : isActive
                    ? 'bg-primary border-2 border-border-focus text-on-primary shadow-card ring-2 ring-focus-ring motion-safe:scale-105'
                    : 'bg-surface border-2 border-border text-text-secondary'
                }`}
              >
                {isDone ? (
                  <Check size={16} className="text-success-text" />
                ) : (
                  <span className="sa-wizard-step-num-badge font-bold">{s.num}</span>
                )}
              </div>

              {/* Step Title & Subtitle */}
              <div className="mt-2 min-w-0 max-w-full">
                <p
                  className={`text-xs sm:text-sm font-semibold truncate ${
                    isActive
                      ? 'text-info-text font-bold'
                      : isDone
                      ? 'text-text-primary'
                      : 'text-text-secondary'
                  }`}
                >
                  {tCopy(s.titleKey)}
                </p>
                <p className="hidden md:block text-xs text-text-secondary truncate mt-0.5">
                  {tCopy(s.descKey)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tip hint underneath horizontal stepper */}
      <div className="mt-4 pt-3 flex items-center gap-2 text-xs text-warning-text bg-warning-bg border border-border px-3 py-2 rounded-xl">
        <Lightbulb size={15} className="text-warning-text shrink-0" />
        <span>{tCopy("COPY.YOU_CAN_UPDATE_THESE_SETTINGS_ANYTIME_FROM_YOUR_DASHBOARD")}</span>
      </div>
    </section>
  );
}

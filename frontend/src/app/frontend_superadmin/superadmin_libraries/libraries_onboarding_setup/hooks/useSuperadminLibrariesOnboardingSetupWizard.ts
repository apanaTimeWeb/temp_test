'use client';

// DATA FLOW: Onboarding Wizard state & API persistence -> PageClient -> Step1..4 Forms.
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_ROUTES } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/config/superadmin_libraries_onboarding_setup.url_config';
import {
  fetchOnboardingState,
  saveOnboardingStep,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/api/superadmin_libraries_onboarding_setup.api';
import type {
  BranchDetailsData,
  ShiftsData,
  SeatsData,
  PlansData,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/types/SuperadminLibrariesOnboardingSetupTypes';
import { SUPERADMIN_SETUP_WIZARD_STEPS as STEPS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/constants/SuperadminLibrariesOnboardingSetupConstants';
import { useSuperadminLibrariesOnboardingSetupUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/hooks/useSuperadminLibrariesOnboardingSetupUnsavedChangesGuard';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveInitialLibraryId(): string {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('libraryId')?.trim();
    if (param && UUID_PATTERN.test(param)) return param;
  }
  return createIdempotencyKey();
}

export function useSuperadminLibrariesOnboardingSetupWizard(unsavedWarning: string) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [libraryId] = useState<string>(resolveInitialLibraryId);
  const [launchNotice, setLaunchNotice] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);
  const [showSkipModal, setShowSkipModal] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const { allowNavigationOnce } = useSuperadminLibrariesOnboardingSetupUnsavedChangesGuard(
    hasUnsavedChanges,
    unsavedWarning,
  );

  const handleWizardDirtyChange = useCallback((dirty: boolean) => {
    if (dirty) setHasUnsavedChanges(true);
  }, []);

  const [branch, setBranch] = useState<BranchDetailsData>({ name: '', address: '', city: '', gst: '' });
  const [shifts, setShifts] = useState<ShiftsData>({ shifts: [] });
  const [seats, setSeats] = useState<SeatsData>({ count: 0, prefix: '' });
  const [plans, setPlans] = useState<PlansData>({ plans: [] });

  useEffect(() => {
    let active = true;
    void fetchOnboardingState(libraryId)
      .then((res) => {
        const payloadObj = extractSuperadminObject(res);
        if (active && payloadObj) {
          const remote = payloadObj as Partial<{
            branch: BranchDetailsData;
            shifts: ShiftsData;
            seats: SeatsData;
            plans: PlansData;
          }>;
          if (remote.branch) setBranch(remote.branch);
          if (remote.shifts) setShifts(remote.shifts);
          if (remote.seats) setSeats(remote.seats);
          if (remote.plans) setPlans(remote.plans);
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [libraryId]);

  const progress = ((step - 1) / (STEPS.length - 1)) * 100;

  const buildStepPayload = (targetStep: number) => {
    const payload: Record<string, unknown> = {
      libraryId,
      step: targetStep,
    };
    if (branch.name.trim().length >= 2 && branch.address.trim().length >= 5 && branch.city.trim().length >= 2) {
      payload.branchDetails = {
        name: branch.name.trim(),
        address: branch.address.trim(),
        city: branch.city.trim(),
        ...(branch.gst?.trim() ? { gst: branch.gst.trim() } : {}),
      };
    }
    if (shifts.shifts.length > 0) {
      payload.shifts = shifts.shifts;
    }
    if (seats.count >= 1 && seats.prefix.trim().length >= 1) {
      payload.seats = { count: seats.count, prefix: seats.prefix.trim() };
    }
    if (plans.plans.length > 0) {
      payload.plans = plans.plans;
    }
    return payload;
  };

  const nextStep = useCallback(() => {
    void saveOnboardingStep(buildStepPayload(step), createIdempotencyKey())
      .then((res) => {
        if (!res.success) throw new Error(res.message || 'Operation failed');
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Operation failed', { id: 'superadmin-onboarding-save-step-error' });
      });
    setStep((s) => Math.min(STEPS.length, s + 1));
  }, [libraryId, step, branch, shifts.shifts, seats, plans.plans]);

  const prevStep = useCallback(() => setStep((s) => Math.max(1, s - 1)), []);

  const handleLaunch = useCallback(async () => {
    if (isLaunching) return;
    setIsLaunching(true);
    setLaunchNotice('');
    try {
      const res = await saveOnboardingStep(buildStepPayload(STEPS.length), createIdempotencyKey());
      if (!res.success) throw new Error(res.message || 'Operation failed');
      toast.success(res.message || 'Library setup launched successfully', { id: 'superadmin-onboarding-launch' });
      setHasUnsavedChanges(false);
      allowNavigationOnce();
      router.push(SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_ROUTES.MODULE_URLS.DASHBOARD);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Operation failed';
      setLaunchNotice(msg);
      toast.error(msg, { id: 'superadmin-onboarding-launch-error' });
    } finally {
      setIsLaunching(false);
    }
  }, [isLaunching, libraryId, branch, shifts.shifts, seats, plans.plans, allowNavigationOnce, router]);

  const handleSkipToDashboard = useCallback(() => {
    allowNavigationOnce();
    router.push(SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_ROUTES.MODULE_URLS.DASHBOARD);
  }, [allowNavigationOnce, router]);

  return {
    step,
    setStep,
    progress,
    branch,
    setBranch,
    shifts,
    setShifts,
    seats,
    setSeats,
    plans,
    setPlans,
    launchNotice,
    isLaunching,
    showSkipModal,
    openSkipModal: () => setShowSkipModal(true),
    closeSkipModal: useCallback(() => setShowSkipModal(false), []),
    setHasUnsavedChanges,
    handleWizardDirtyChange,
    nextStep,
    prevStep,
    handleLaunch,
    handleSkipToDashboard,
  };
}

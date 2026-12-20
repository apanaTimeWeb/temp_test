'use client';

// DATA FLOW: Onboarding Wizard state & retry-safe API persistence -> PageClient -> Step1..4 Forms.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_ROUTES } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/config/superadmin_libraries_onboarding_setup.url_config';
import {
  fetchOnboardingState,
  saveOnboardingStep,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/api/superadmin_libraries_onboarding_setup.api';
import { extractOnboardingObject } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/utils/SuperadminLibrariesOnboardingSetupEnvelope';
import type {
  BranchDetailsData, ShiftsData, SeatsData, PlansData,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/types/SuperadminLibrariesOnboardingSetupTypes';
import { SUPERADMIN_SETUP_WIZARD_STEPS as STEPS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/constants/SuperadminLibrariesOnboardingSetupConstants';
import { useSuperadminLibrariesOnboardingSetupUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/hooks/useSuperadminLibrariesOnboardingSetupUnsavedChangesGuard';
import {
  buildOnboardingStepPayload,
  resolveInitialOnboardingLibraryId,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/utils/SuperadminLibrariesOnboardingSetupMappers';

export function useSuperadminLibrariesOnboardingSetupWizard(unsavedWarning: string) {
  const t = useTranslations('SUPERADMIN_SETUP_WIZARD');
  const tRef = useRef(t);
  tRef.current = t;
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [libraryId] = useState<string>(resolveInitialOnboardingLibraryId);
  const [isHydrating, setIsHydrating] = useState<boolean>(true);
  const [isSavingStep, setIsSavingStep] = useState<boolean>(false);
  const [launchNotice, setLaunchNotice] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);
  const [showSkipModal, setShowSkipModal] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const intentKeysRef = useRef<Map<string, string>>(new Map());

  const { allowNavigationOnce } = useSuperadminLibrariesOnboardingSetupUnsavedChangesGuard(hasUnsavedChanges, unsavedWarning);
  const handleWizardDirtyChange = useCallback((dirty: boolean) => { if (dirty) setHasUnsavedChanges(true); }, []);

  const getStepKey = useCallback((stepNum: number) => {
    const slot = `step:${libraryId}:${stepNum}`;
    const existing = intentKeysRef.current.get(slot);
    if (existing) return existing;
    const next = createIdempotencyKey();
    intentKeysRef.current.set(slot, next);
    return next;
  }, [libraryId]);

  const clearStepKey = useCallback((stepNum: number) => {
    intentKeysRef.current.delete(`step:${libraryId}:${stepNum}`);
  }, [libraryId]);

  const [branch, setBranch] = useState<BranchDetailsData>({ name: '', address: '', city: '', gst: '' });
  const [shifts, setShifts] = useState<ShiftsData>({ shifts: [] });
  const [seats, setSeats] = useState<SeatsData>({ count: 0, prefix: '' });
  const [plans, setPlans] = useState<PlansData>({ plans: [] });

  useEffect(() => {
    let active = true;
    setIsHydrating(true);
    void fetchOnboardingState(libraryId)
      .then((res) => {
        if (!active) return;
        const payloadObj = extractOnboardingObject(res);
        if (res.success && payloadObj) {
          const remote = payloadObj as Partial<{ branch: BranchDetailsData; shifts: ShiftsData; seats: SeatsData; plans: PlansData }>;
          if (remote.branch) setBranch(remote.branch);
          if (remote.shifts) setShifts(remote.shifts);
          if (remote.seats) setSeats(remote.seats);
          if (remote.plans) setPlans(remote.plans);
        } else if (!res.success && res.statusCode && res.statusCode !== 404) {
          toast.error(tRef.current('COPY.TOAST_LOAD_ERROR'), { id: 'superadmin-onboarding-load-error' });
        }
      })
      .catch(() => undefined)
      .finally(() => { if (active) setIsHydrating(false); });
    return () => { active = false; };
  }, [libraryId]);

  const progress = ((step - 1) / (STEPS.length - 1)) * 100;

  const nextStep = useCallback(async (
    overrides?: Partial<{ branch: BranchDetailsData; shifts: ShiftsData; seats: SeatsData; plans: PlansData }>,
  ) => {
    if (isSavingStep) return;
    setIsSavingStep(true);
    try {
      const res = await saveOnboardingStep(
        buildOnboardingStepPayload(libraryId, step, overrides?.branch ?? branch, overrides?.shifts ?? shifts, overrides?.seats ?? seats, overrides?.plans ?? plans),
        getStepKey(step),
      );
      if (!res.success) throw new Error(tRef.current('COPY.TOAST_SAVE_ERROR'));
      clearStepKey(step);
      setStep((s) => Math.min(STEPS.length, s + 1));
    } catch {
      toast.error(tRef.current('COPY.TOAST_SAVE_ERROR'), { id: 'superadmin-onboarding-save-step-error' });
    } finally {
      setIsSavingStep(false);
    }
  }, [isSavingStep, libraryId, step, branch, shifts, seats, plans, getStepKey, clearStepKey]);

  const prevStep = useCallback(() => setStep((s) => Math.max(1, s - 1)), []);

  const handleLaunch = useCallback(async () => {
    if (isLaunching) return;
    setIsLaunching(true);
    setLaunchNotice('');
    try {
      const res = await saveOnboardingStep(
        buildOnboardingStepPayload(libraryId, STEPS.length, branch, shifts, seats, plans),
        getStepKey(STEPS.length),
      );
      if (!res.success) throw new Error(tRef.current('COPY.TOAST_LAUNCH_ERROR'));
      clearStepKey(STEPS.length);
      toast.success(tRef.current('COPY.TOAST_LAUNCH_OK'), { id: 'superadmin-onboarding-launch' });
      setHasUnsavedChanges(false);
      allowNavigationOnce();
      router.push(SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_ROUTES.MODULE_URLS.DASHBOARD);
    } catch {
      const msg = tRef.current('COPY.TOAST_LAUNCH_ERROR');
      setLaunchNotice(msg);
      toast.error(msg, { id: 'superadmin-onboarding-launch-error' });
    } finally {
      setIsLaunching(false);
    }
  }, [isLaunching, libraryId, branch, shifts, seats, plans, getStepKey, clearStepKey, allowNavigationOnce, router]);

  const handleSkipToDashboard = useCallback(() => {
    allowNavigationOnce();
    router.push(SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_ROUTES.MODULE_URLS.DASHBOARD);
  }, [allowNavigationOnce, router]);

  return {
    step, setStep, progress, isHydrating, isSavingStep,
    branch, setBranch, shifts, setShifts, seats, setSeats, plans, setPlans,
    launchNotice, isLaunching, showSkipModal,
    openSkipModal: () => setShowSkipModal(true),
    closeSkipModal: useCallback(() => setShowSkipModal(false), []),
    setHasUnsavedChanges, handleWizardDirtyChange, nextStep, prevStep, handleLaunch, handleSkipToDashboard,
  };
}

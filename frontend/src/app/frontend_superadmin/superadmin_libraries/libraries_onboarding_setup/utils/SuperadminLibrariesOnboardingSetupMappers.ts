// RESPONSIBILITY: Onboarding wizard payload & initial library ID resolution helpers.
import { createIdempotencyKey } from '@/lib/api';
import type {
  BranchDetailsData,
  PlansData,
  SeatsData,
  ShiftsData,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/types/SuperadminLibrariesOnboardingSetupTypes';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function resolveInitialOnboardingLibraryId(): string {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('libraryId')?.trim();
    if (param && UUID_PATTERN.test(param)) return param;
  }
  return createIdempotencyKey();
}

export function buildOnboardingStepPayload(
  libraryId: string,
  targetStep: number,
  branch: BranchDetailsData,
  shifts: ShiftsData,
  seats: SeatsData,
  plans: PlansData,
): Record<string, unknown> {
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
  if (shifts.shifts.length > 0) payload.shifts = shifts.shifts;
  if (seats.count >= 1 && seats.prefix.trim().length >= 1) {
    payload.seats = { count: seats.count, prefix: seats.prefix.trim() };
  }
  if (plans.plans.length > 0) payload.plans = plans.plans;
  return payload;
}

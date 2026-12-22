import { DEFAULT_LIBRARY_PRICING_CONFIG } from '@/app/frontend_manager/manager_members/members_new_admission/constants/ManagerMembersNewAdmissionPricingConstants';
import type { LibraryPricingConfig } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';

/** Returns base fallback pricing config without browserStorage persistence (live pricing comes from backend options). */
export function getLibraryPricingConfig(): LibraryPricingConfig {
  return DEFAULT_LIBRARY_PRICING_CONFIG;
}

/** No-op compatibility wrapper; authoritative pricing rules are persisted in PostgreSQL via Admin Plans. */
export function saveLibraryPricingConfig(_config: LibraryPricingConfig): void {
  // Intentionally does not persist business pricing rules in browserStorage (Rule 15F.8).
}

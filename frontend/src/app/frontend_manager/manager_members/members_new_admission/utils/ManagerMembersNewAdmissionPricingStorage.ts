import { DEFAULT_LIBRARY_PRICING_CONFIG } from '@/app/frontend_manager/manager_members/members_new_admission/constants/ManagerMembersNewAdmissionPricingConstants';
import type { LibraryPricingConfig } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';
import { readBrowserStorageItem, writeBrowserStorageItem } from '@/lib/browserStorage';

const STORAGE_KEY = 'LIBRARY_OS_PRICING_CONFIG_V1';

/** Reads persisted branch pricing config with safe fallback to defaults. */
export function getLibraryPricingConfig(): LibraryPricingConfig {
  const read = readBrowserStorageItem(STORAGE_KEY);
  if (read.available && read.value) {
    try {
      const parsed = JSON.parse(read.value) as LibraryPricingConfig;
      if (Array.isArray(parsed.shifts) && Array.isArray(parsed.durationTiers)) {
        return parsed;
      }
    } catch {
      // Fallback on corrupt payload
    }
  }
  return DEFAULT_LIBRARY_PRICING_CONFIG;
}

/** Persists branch pricing configuration and emits a local window update event. */
export function saveLibraryPricingConfig(config: LibraryPricingConfig): void {
  try {
    writeBrowserStorageItem(STORAGE_KEY, JSON.stringify(config));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('library_pricing_updated', { detail: config }));
    }
  } catch {
    // Storage quota or SSR fallback
  }
}

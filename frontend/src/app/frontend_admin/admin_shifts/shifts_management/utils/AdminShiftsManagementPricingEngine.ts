import {
  DEFAULT_LIBRARY_PRICING_CONFIG,
  LIBRARY_PRICING_STORAGE_KEY,
} from '@/app/frontend_admin/admin_shifts/shifts_management/constants/admin_shifts_management.constants';
import type { LibraryPricingConfig } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import { readBrowserStorageItem, writeBrowserStorageItem } from '@/lib/browserStorage';

export function getLibraryPricingConfig(): LibraryPricingConfig {
  const read = readBrowserStorageItem(LIBRARY_PRICING_STORAGE_KEY);
  if (read.available && read.value) {
    try {
      const parsed = JSON.parse(read.value) as LibraryPricingConfig;
      if (Array.isArray(parsed.shifts) && Array.isArray(parsed.durationTiers)) return parsed;
    } catch {
      // Fallback on corrupt payload
    }
  }
  return DEFAULT_LIBRARY_PRICING_CONFIG;
}

export function saveLibraryPricingConfig(config: LibraryPricingConfig): void {
  try {
    writeBrowserStorageItem(LIBRARY_PRICING_STORAGE_KEY, JSON.stringify(config));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('library_pricing_updated', { detail: config }));
    }
  } catch {
    // Storage quota or SSR fallback
  }
}

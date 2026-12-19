// RESPONSIBILITY: Debounce live search inputs for plans_pricing_catalog by at least 300ms.
// FLOW: Search input state -> useSuperadminPlansPricingCatalogDebounce -> debounced query filter.
'use client';

import { useEffect, useState } from 'react';

export const PLANS_PRICING_CATALOG_SEARCH_DEBOUNCE_MS = 300;

export function useSuperadminPlansPricingCatalogDebounce<T>(
  value: T,
  delayMs = PLANS_PRICING_CATALOG_SEARCH_DEBOUNCE_MS,
): T {
  const safeDelay = Math.max(PLANS_PRICING_CATALOG_SEARCH_DEBOUNCE_MS, delayMs);
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), safeDelay);
    return () => window.clearTimeout(timer);
  }, [value, safeDelay]);

  return debounced;
}

// RESPONSIBILITY: Debounce live search inputs for subscriptions_active_subscribers by at least 300ms.
// FLOW: Search input state -> useSuperadminSubscriptionsActiveSubscribersDebounce -> debounced query filter.
'use client';

import { useEffect, useState } from 'react';

export const ACTIVE_SUBSCRIBERS_SEARCH_DEBOUNCE_MS = 300;

/**
 * Returns a debounced copy of `value` after `delayMs` (enforced minimum 300ms).
 */
export function useSuperadminSubscriptionsActiveSubscribersDebounce<T>(
  value: T,
  delayMs = ACTIVE_SUBSCRIBERS_SEARCH_DEBOUNCE_MS,
): T {
  const safeDelay = Math.max(ACTIVE_SUBSCRIBERS_SEARCH_DEBOUNCE_MS, delayMs);
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, safeDelay);
    return () => window.clearTimeout(timer);
  }, [value, safeDelay]);

  return debounced;
}

// RESPONSIBILITY: Debounce rapidly changing search/filter text values inside subscriptions_overview (>= 300ms).
// DATA FLOW: Input value -> useSuperadminSubscriptionsOverviewDebounce -> debounced value -> query params.
'use client';

import { useEffect, useState } from 'react';

export const SUBSCRIPTIONS_SEARCH_DEBOUNCE_MS = 300;

/**
 * Returns a debounced copy of `value` delayed by at least 300ms to prevent API request storms on keystrokes.
 * @param value Raw text input value.
 * @param delayMs Debounce interval in milliseconds (defaults to 300ms).
 */
export function useSuperadminSubscriptionsOverviewDebounce(
  value: string,
  delayMs: number = SUBSCRIPTIONS_SEARCH_DEBOUNCE_MS,
): string {
  const [debounced, setDebounced] = useState(value);

  // Effect contract: schedule a single timer per input change and clear any pending timer on change/unmount.
  useEffect(() => {
    const safeDelay = Math.max(SUBSCRIPTIONS_SEARCH_DEBOUNCE_MS, delayMs);
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, safeDelay);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

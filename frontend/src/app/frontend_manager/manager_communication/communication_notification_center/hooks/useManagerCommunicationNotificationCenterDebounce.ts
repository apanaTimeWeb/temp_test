'use client';
// RESPONSIBILITY: Debounce rapidly changing search input values to avoid excess filtering/renders.

import { useEffect, useState } from 'react';

export function useManagerNotificationCenterDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

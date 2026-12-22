'use client';
// RESPONSIBILITY: Generic debounce hook (>= 300ms for search inputs) owned locally by attendance_daily.

import { useEffect, useState } from 'react';

export function useManagerAttendanceDailyDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

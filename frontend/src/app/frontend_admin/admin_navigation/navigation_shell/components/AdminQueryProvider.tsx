'use client';
import type { AdminQueryProviderProps } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/types/AdminApplicationInfrastructureApplicationInfrastructureComponentsComponentTypes';
import { registerAuthClearHandler } from '@/lib/auth';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

/** Owns one stable QueryClient for the Admin frontend role and clears it on auth reset/logout. */
export function AdminQueryProvider({ children }: AdminQueryProviderProps) {
  const [queryClient] = useState(
    () => new QueryClient({
      defaultOptions: {
        queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
        mutations: { retry: false },
      },
    }),
  );

  useEffect(() => registerAuthClearHandler(() => queryClient.clear()), [queryClient]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

export type { AdminQueryProviderProps };

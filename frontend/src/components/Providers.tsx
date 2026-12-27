'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import NextDevIndicator from '@/components/NextDevIndicator';
import { FormInvalidFocusObserver } from '@/components/FormInvalidFocusObserver';
import { registerAuthClearHandler } from '@/lib/auth';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: false,
          },
        },
      }),
  );

  useEffect(() => {
    return registerAuthClearHandler(() => {
      queryClient.clear();
    });
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <FormInvalidFocusObserver />
      <NextDevIndicator />
    </QueryClientProvider>
  );
}


'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import NextDevIndicator from '@/components/NextDevIndicator';
import { FormInvalidFocusObserver } from '@/components/FormInvalidFocusObserver';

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

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <FormInvalidFocusObserver />
      <NextDevIndicator />
    </QueryClientProvider>
  );
}


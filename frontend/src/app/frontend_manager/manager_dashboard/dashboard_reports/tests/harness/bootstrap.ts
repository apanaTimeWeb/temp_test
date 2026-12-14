import { QueryClient } from '@tanstack/react-query';

/** Creates an isolated TanStack QueryClient for standalone dashboard reports harness and test runs. */
export function createManagerDashboardReportsTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

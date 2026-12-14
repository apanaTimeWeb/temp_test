import { QueryClient } from '@tanstack/react-query';

/** Creates an isolated TanStack QueryClient for standalone dashboard overview harness and test runs. */
export function createManagerDashboardOverviewTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

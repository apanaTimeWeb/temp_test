export const MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS = {
  all: ['manager', 'accounts_assets', 'seat_gap_report'] as const,
  list: (libraryId: string | undefined) =>
    ['manager', 'accounts_assets', 'seat_gap_report', 'list', libraryId ?? 'active'] as const,
  enquiries: (libraryId: string | undefined) =>
    ['manager', 'accounts_assets', 'seat_gap_report', 'enquiries', libraryId ?? 'active'] as const,
} as const;

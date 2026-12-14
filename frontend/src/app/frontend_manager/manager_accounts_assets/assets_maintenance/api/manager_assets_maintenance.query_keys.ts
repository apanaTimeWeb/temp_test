export const MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS = {
  all: ['manager', 'accounts_assets', 'assets_maintenance'] as const,
  list: (libraryId: string | undefined) =>
    ['manager', 'accounts_assets', 'assets_maintenance', 'list', libraryId ?? 'active'] as const,
  assets: (libraryId: string | undefined) =>
    ['manager', 'accounts_assets', 'assets_maintenance', 'assets', libraryId ?? 'active'] as const,
} as const;

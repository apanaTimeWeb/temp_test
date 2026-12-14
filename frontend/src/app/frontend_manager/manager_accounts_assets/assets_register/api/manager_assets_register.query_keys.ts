export const MANAGER_ASSETS_REGISTER_QUERY_KEYS = {
  all: ['manager', 'accounts_assets', 'assets_register'] as const,
  list: (libraryId: string | undefined) =>
    ['manager', 'accounts_assets', 'assets_register', 'list', libraryId ?? 'active'] as const,
} as const;

// RESPONSIBILITY: Canonical route and API endpoint configuration for admin assets maintenance viewer.
// FLOW: api/ | not-found.tsx -> admin_assets_maintenance.url_config.ts

export const ADMIN_ASSETS_MAINTENANCE_ROUTES = {
  root: '/admin/admin_assets/assets_maintenance' as const,
} as const;

export const ADMIN_ASSETS_MAINTENANCE_API = {
  list: '/api/v1/admin/assets/maintenance' as const,
  kpis: '/api/v1/admin/assets/maintenance/kpis' as const,
} as const;

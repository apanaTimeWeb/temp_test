// config/admin_assets_register.url_config.ts
// Owned by: admin/admin_assets/assets_register autonomous sub-module

export const ADMIN_ASSETS_REGISTER_ROUTES = {
  root: '/admin/admin_assets/assets_register' as const,
  detail: (id: string) => `/admin/admin_assets/assets_register?view=detail&id=${encodeURIComponent(id)}` as const,
} as const;

export const ADMIN_ASSETS_REGISTER_API = {
  list: '/api/v1/admin/assets' as const,
  detail: (id: string) => `/api/v1/admin/assets/${encodeURIComponent(id)}` as const,
  create: '/api/v1/admin/assets' as const,
  update: (id: string) => `/api/v1/admin/assets/${encodeURIComponent(id)}` as const,
  delete: (id: string) => `/api/v1/admin/assets/${encodeURIComponent(id)}` as const,
  updateAmc: (id: string) => `/api/v1/admin/assets/${encodeURIComponent(id)}/amc` as const,
  kpis: '/api/v1/admin/assets/kpis' as const,
} as const;


// RESPONSIBILITY: Ambient core host contract stubs for standalone dashboard-overview compilation.
// STRUCTURAL_SCAFFOLD_ONLY
// Host monolith tsconfig compiles real @/core/* and @/backend-admin/admin-core/* modules directly;
// adding `declare module '@/...'` here causes TS2300 duplicate identifier collisions during host build.
// Consumed host contracts (6/7): JwtAuthGuard, RolesGuard, AdminTenantScope, ApiSuccess, CoreFeatureEntitlementGuard, RequireFeature.

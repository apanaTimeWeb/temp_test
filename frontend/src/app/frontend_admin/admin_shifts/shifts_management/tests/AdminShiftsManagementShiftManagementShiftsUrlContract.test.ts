import { ADMIN_SHIFTS_MANAGEMENT_ROUTES } from '@/app/frontend_admin/admin_shifts/shifts_management/config/admin_shifts_management.url_config';
import { describe, expect, it } from 'vitest';

describe('admin_shifts canonical URL contract', () => {
  it('exports a stable route owned by this module', () => {
    expect(ADMIN_SHIFTS_MANAGEMENT_ROUTES.ROOT).toBe('/admin/admin_shifts/shifts_management');
  });

  it('preserves a direct, refreshable URL for shift management', () => {
    expect(ADMIN_SHIFTS_MANAGEMENT_ROUTES.ROOT).toBe('/admin/admin_shifts/shifts_management');
  });
});

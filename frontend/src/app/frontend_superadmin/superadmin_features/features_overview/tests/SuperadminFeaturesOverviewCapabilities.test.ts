// RESPONSIBILITY: Verify all 16 library modules are defined with complete contract properties.
import { describe, it, expect, vi } from 'vitest';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import { fetchPlatformModuleStates, fetchTenantOverrides } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import { SUPERADMIN_FEATURES_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_features/features_overview/config/superadmin_features_overview.url_config';

describe('Superadmin Features Overview - 16 Library Modules Registry', () => {
  it('should contain exactly 16 modules as per specification', () => {
    expect(ALL_16_LIBRARY_MODULES).toHaveLength(16);
  });

  it('should verify all required module keys are present', () => {
    const keys = ALL_16_LIBRARY_MODULES.map((m) => m.key);
    const requiredKeys = [
      'dashboard',
      'lockers',
      'members',
      'seats',
      'attendance',
      'finance',
      'accounts',
      'communication',
      'staff_management',
      'reports',
      'export_import',
      'advanced_analytics',
      'whatsapp_integration',
      'sms_integration',
      'barcode_qr',
      'api_access',
    ];

    for (const key of requiredKeys) {
      expect(keys).toContain(key);
    }
  });

  it('should match the exact 16 module names requested by user', () => {
    const names = ALL_16_LIBRARY_MODULES.map((m) => m.name);
    const expectedNames = [
      'Dashboard',
      'Locker Management',
      'Members',
      'Seat Management',
      'Attendance & Biometrics',
      'Finance',
      'Accounts',
      'Communication',
      'Staff Management',
      'Reports',
      'Export & Import',
      'Advanced Analytics',
      'WhatsApp Integration',
      'SMS Integration',
      'Barcode/QR',
      'API Access',
    ];

    for (const expected of expectedNames) {
      expect(names).toContain(expected);
    }
  });

  it('should verify each wired module has real admin/manager API endpoints and unwired switches have none', () => {
    for (const mod of ALL_16_LIBRARY_MODULES) {
      expect(mod.id).toBeTruthy();
      expect(mod.name.length).toBeGreaterThan(3);
      expect(mod.description.length).toBeGreaterThan(10);
      if (mod.unwired) {
        expect(mod.apiEndpoints).toHaveLength(0);
      } else if (mod.id === 'mod_export_import' || mod.id === 'mod_api_access') {
        expect(mod.description).toContain('CorePlanCapabilityService');
      } else {
        expect(mod.apiEndpoints.length).toBeGreaterThan(0);
        for (const endpoint of mod.apiEndpoints) {
          expect(endpoint.startsWith('/api/v1/admin/') || endpoint.startsWith('/api/v1/manager/')).toBe(true);
        }
      }
    }
  });

  it('should verify all modules have valid category and minimum plan tier', () => {
    const validCategories = ['core', 'operations', 'finance', 'engagement', 'developer'];
    const validTiers = ['Starter', 'Professional', 'Enterprise'];

    for (const mod of ALL_16_LIBRARY_MODULES) {
      expect(validCategories).toContain(mod.category);
      expect(validTiers).toContain(mod.minPlanTier);
    }
  });

  it('exposes features api service and endpoint url configurations', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      const payload = url.includes('tenant-overrides')
        ? { success: true, data: [], requestId: 'req-overrides' }
        : {
            success: true,
            data: [
              {
                moduleId: 'dashboard',
                platformDefault: true,
                starterPlanAllowed: true,
                professionalPlanAllowed: true,
                enterprisePlanAllowed: true,
              },
            ],
            requestId: 'req-modules',
          };
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    try {
      const states = await fetchPlatformModuleStates();
      expect(states.success).toBe(true);
      expect(states.data.length).toBeGreaterThan(0);

      const overrides = await fetchTenantOverrides();
      expect(overrides.success).toBe(true);

      expect(SUPERADMIN_FEATURES_OVERVIEW_ROUTES.PAGE_ROUTE).toBe('/superadmin/superadmin_features/features_overview');
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

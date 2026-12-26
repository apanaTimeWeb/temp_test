import { MANAGER_ASSETS_REGISTER_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants';
import { managerAssetsRegisterAssetFormSchema } from '@/app/frontend_manager/manager_accounts_assets/assets_register/schemas/ManagerAssetsRegisterAssetFormSchema';
import { describe, expect, it } from 'vitest';

describe('managerAssetsRegisterAssetFormSchema', () => {
  it('validates a complete, valid asset registration payload with optional DTO fields', () => {
    const validData = {
      name: 'Ergonomic Mesh Chair Model X',
      category: 'Furniture',
      purchaseValue: '4500',
      location: 'Reading Hall A',
      purchaseDate: '2026-05-10',
      status: 'active',
      vendorName: 'Comfort Seating Co',
      serialNumber: 'CHR-001',
      notes: '5 year warranty',
    };

    const result = managerAssetsRegisterAssetFormSchema.safeParse(validData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe('Ergonomic Mesh Chair Model X');
      expect(result.data.purchaseValue).toBe(4500);
      expect(result.data.category).toBe('Furniture');
      expect(result.data.vendorName).toBe('Comfort Seating Co');
    }
  });

  it('returns localized validation key when asset name is shorter than 2 chars or exceeds 120', () => {
    const shortRes = managerAssetsRegisterAssetFormSchema.safeParse({
      name: 'A',
      category: 'Furniture',
      purchaseValue: '1000',
      location: 'Hall',
      purchaseDate: '2026-05-10',
    });
    expect(shortRes.success).toBe(false);
    if (!shortRes.success) {
      expect(shortRes.error.flatten().fieldErrors.name?.[0]).toBe('validation_name_min');
    }

    const longRes = managerAssetsRegisterAssetFormSchema.safeParse({
      name: 'A'.repeat(121),
      category: 'Furniture',
      purchaseValue: '1000',
      location: 'Hall',
      purchaseDate: '2026-05-10',
    });
    expect(longRes.success).toBe(false);
    if (!longRes.success) {
      expect(longRes.error.flatten().fieldErrors.name?.[0]).toBe('validation_name_max');
    }
  });

  it('fails when purchase cost is zero, negative, or exceeds DTO max', () => {
    const base = {
      name: 'Daikin AC',
      category: 'Appliance',
      location: 'Hall',
      purchaseDate: '2026-05-10',
    };

    expect(managerAssetsRegisterAssetFormSchema.safeParse({ ...base, purchaseValue: '0' }).success).toBe(false);
    expect(managerAssetsRegisterAssetFormSchema.safeParse({ ...base, purchaseValue: '-500' }).success).toBe(false);
    expect(
      managerAssetsRegisterAssetFormSchema.safeParse({
        ...base,
        purchaseValue: String(MANAGER_ASSETS_REGISTER_LIMITS.COST_MINOR_MAX / 100 + 1),
      }).success,
    ).toBe(false);
    expect(
      managerAssetsRegisterAssetFormSchema.safeParse({
        ...base,
        purchaseValue: '15000000',
      }).success,
    ).toBe(true);
  });

  it('requires explicit location without fake fallback default', () => {
    const res = managerAssetsRegisterAssetFormSchema.safeParse({
      name: 'Laser Printer',
      category: 'Electronics',
      purchaseValue: '8000',
      location: '',
      purchaseDate: '2026-01-01',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.flatten().fieldErrors.location?.[0]).toBe('validation_location_required');
    }
  });

  it('allows all 3 statuses: active, maintenance, and disposed', () => {
    ['active', 'maintenance', 'disposed'].forEach((status) => {
      const result = managerAssetsRegisterAssetFormSchema.safeParse({
        name: 'Old Laser Printer',
        category: 'Electronics',
        purchaseValue: '8000',
        location: 'Storage',
        purchaseDate: '2026-01-01',
        status,
      });
      expect(result.success).toBe(true);
    });
  });
});

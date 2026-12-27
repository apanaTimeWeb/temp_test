// RESPONSIBILITY: Pure view/payload helpers keeping ManagerAssetsRegisterPage <= 300L and mutations hook <= 150L.
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';

const CATEGORY_KEY_MAP: Readonly<Record<string, string>> = {
  AC_HVAC: 'category_ac_hvac',
  INVERTER_POWER: 'category_inverter_power',
  FURNITURE: 'category_furniture',
  WATER_PURIFIER: 'category_water_purifier',
  CCTV_SECURITY: 'category_cctv_security',
  NETWORK_HARDWARE: 'category_network_hardware',
  ELECTRONICS: 'category_electronics',
  OTHER: 'category_other',
  Appliance: 'category_appliance',
  Security: 'category_security',
  Furniture: 'category_furniture',
  Electronics: 'category_electronics',
};

export const ASSET_STATUS_TO_BACKEND: Readonly<Record<ManagerAssetsRegisterAsset['status'], string>> = {
  active: 'OPERATIONAL',
  maintenance: 'UNDER_REPAIR',
  disposed: 'DISPOSED',
};

export function translateAssetCategory(category: string, tUi: (key: string) => string): string {
  const key = CATEGORY_KEY_MAP[category];
  return key ? tUi(key) : category;
}

export function translateAssetStatus(status: ManagerAssetsRegisterAsset['status'], tUi: (key: string) => string): string {
  if (status === 'active') return tUi('status_active');
  if (status === 'maintenance') return tUi('status_maintenance');
  if (status === 'disposed') return tUi('status_disposed');
  return status;
}

export function filterAndSortAssets(
  assets: readonly ManagerAssetsRegisterAsset[],
  statusFilter: string,
  catFilter: string,
  debouncedSearch: string,
  sortField: keyof ManagerAssetsRegisterAsset | null,
  sortDirection: 'asc' | 'desc',
): ManagerAssetsRegisterAsset[] {
  const q = debouncedSearch.trim().toLowerCase();
  const visible = assets.filter((a) => {
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchCat = catFilter === 'all' || a.category === catFilter;
    const matchQ =
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.location.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q) ||
      (a.assetCode ?? '').toLowerCase().includes(q) ||
      (a.serialNumber ?? '').toLowerCase().includes(q) ||
      (a.vendorName ?? '').toLowerCase().includes(q);
    return matchStatus && matchCat && matchQ;
  });
  if (!sortField) return visible;
  return [...visible].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];
    const cmp =
      typeof aVal === 'number' && typeof bVal === 'number'
        ? aVal - bVal
        : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, { numeric: true, sensitivity: 'base' });
    return sortDirection === 'asc' ? cmp : -cmp;
  });
}

export function buildCreateAssetPayload(asset: ManagerAssetsRegisterAsset, fallbackBranchId?: string | null) {
  const branchId = asset.branchId ?? fallbackBranchId;
  return {
    ...(branchId ? { branchId } : {}),
    name: asset.name,
    category: asset.category,
    locationWithinBranch: asset.location || undefined,
    purchaseDate: asset.purchaseDate || undefined,
    ...(asset.warrantyExpiryDate ? { warrantyExpiryDate: asset.warrantyExpiryDate } : {}),
    purchaseCostMinor: Math.max(0, Math.round(Number(asset.purchaseValue || 0))),
    ...(asset.currency ? { currency: asset.currency } : {}),
    status: ASSET_STATUS_TO_BACKEND[asset.status] ?? 'OPERATIONAL',
    ...(asset.vendorName ? { vendorName: asset.vendorName } : {}),
    ...(asset.serialNumber ? { serialNumber: asset.serialNumber } : {}),
    ...(asset.notes ? { notes: asset.notes } : {}),
  };
}

import type { ManagerAssetsRegisterAsset } from '../../types/ManagerAssetsRegisterComponentTypes';

export const MANAGER_ASSETS_REGISTER_SCENARIOS = {
  assets: [
    {
      id: 1,
      name: 'Daikin 2-Ton Inverter AC',
      category: 'Appliance',
      purchaseDate: '2025-06-15',
      purchaseValue: 5400000,
      currentValue: 4860000,
      location: 'Main Reading Hall',
      status: 'active',
    },
    {
      id: 2,
      name: 'Hikvision 8-Ch NVR & CCTV Kit',
      category: 'Security',
      purchaseDate: '2025-01-10',
      purchaseValue: 3200000,
      currentValue: 2720000,
      location: 'Entrance & Reception',
      status: 'maintenance',
    },
  ] satisfies ManagerAssetsRegisterAsset[],
} as const;

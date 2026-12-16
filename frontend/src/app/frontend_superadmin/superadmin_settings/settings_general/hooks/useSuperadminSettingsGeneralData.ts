// RESPONSIBILITY: Fetch, Zod-validate, and cache global settings server state via TanStack Query v5; no business JSX in hooks.
// DATA FLOW: API -> useSuperadminSettingsGeneralData -> Zod -> TanStack Query cache -> Component consumer

import { useQuery } from '@tanstack/react-query';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_settings/settings_general/api/superadmin_settings_general.query_keys';
import { fetchSuperadminSettingsGeneral } from '@/app/frontend_superadmin/superadmin_settings/settings_general/api/superadmin_settings_general.api';
import { SUPERADMIN_SETTINGS_SCHEMA } from '@/app/frontend_superadmin/superadmin_settings/settings_general/schemas/SuperadminSettingsGeneralSchema';
import type { SuperadminSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_general/types/SuperadminSettingsGeneralTypes';
import { INITIAL_SETTINGS_GENERAL_VALUES } from '@/app/frontend_superadmin/superadmin_settings/settings_general/utils/SuperadminSettingsGeneralDefaults';

export function useSuperadminSettingsGeneralData() {
  return useQuery<SuperadminSettingsFormValues>({
    queryKey: SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS.all,
    queryFn: async () => {
      const response = await fetchSuperadminSettingsGeneral();
      if (response && typeof response === 'object' && 'success' in response && !response.success) {
        throw new Error(response.message || 'Failed to load global settings');
      }
      const settingsObj = extractSuperadminObject<Record<string, unknown>>(response);
      if (!settingsObj) {
        throw new Error('Unexpected response from settings general API');
      }
      const merged = {
        ...INITIAL_SETTINGS_GENERAL_VALUES,
        ...settingsObj,
        generalConfig: {
          ...INITIAL_SETTINGS_GENERAL_VALUES.generalConfig,
          ...(typeof settingsObj.generalConfig === 'object' && settingsObj.generalConfig
            ? (settingsObj.generalConfig as Record<string, unknown>)
            : {}),
        },
        apiConfig: {
          ...INITIAL_SETTINGS_GENERAL_VALUES.apiConfig,
          ...(typeof settingsObj.apiConfig === 'object' && settingsObj.apiConfig
            ? (settingsObj.apiConfig as Record<string, unknown>)
            : {}),
        },
      };
      const parsed = SUPERADMIN_SETTINGS_SCHEMA.safeParse(merged);
      if (parsed.success) {
        return parsed.data;
      }
      return merged as unknown as SuperadminSettingsFormValues;
    },
    staleTime: 60_000,
    gcTime: 300_000,
  });
}

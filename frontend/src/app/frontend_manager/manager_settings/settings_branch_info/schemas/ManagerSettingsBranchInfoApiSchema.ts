import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { z } from 'zod';

const RawBranchInfoSchema = z.object({}).passthrough();

export const ManagerSettingsBranchInfoApiResponseSchema = RawBranchInfoSchema.transform(
  (row): Partial<ManagerSettingsBranchInfoDraft> => row as Partial<ManagerSettingsBranchInfoDraft>,
);

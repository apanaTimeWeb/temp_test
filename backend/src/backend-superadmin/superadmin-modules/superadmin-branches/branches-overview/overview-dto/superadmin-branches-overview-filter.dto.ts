// RESPONSIBILITY: Query filter DTO for paginated branch directory reads (Rule 17, Rule 92, Rule 94).
// FLOW: QueryController -> superadmin-branches-overview-filter.dto.ts -> BranchDirectoryQueryService.

import { z } from 'zod';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';
import type { BranchOperatingStatus } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

export const BranchDirectoryFilterSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.DEFAULT_PAGE),
    limit: z.coerce.number().int().min(1).max(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.MAX_LIMIT).default(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.DEFAULT_LIMIT),
    libraryId: z.string().uuid().optional(),
    status: z.enum(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.STATUSES).optional(),
    search: z.string().trim().max(100).optional(),
    sortBy: z.enum(SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ALLOWED_SORT_FIELDS).optional(),
    sortOrder: z.enum(['ASC', 'DESC']).optional(),
    format: z.enum(['json', 'rag']).optional(),
  })
  .strict();

export class SuperadminBranchesOverviewFilterDto {
  declare page: number;
  declare limit: number;
  declare libraryId?: string;
  declare status?: BranchOperatingStatus;
  declare search?: string;
  declare sortBy?: 'id' | 'code' | 'name' | 'city' | 'status' | 'createdAt' | 'updatedAt';
  declare sortOrder?: 'ASC' | 'DESC';
  declare format?: 'json' | 'rag';
}

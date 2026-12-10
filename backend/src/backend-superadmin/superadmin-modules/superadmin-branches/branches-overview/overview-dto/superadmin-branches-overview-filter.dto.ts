// RESPONSIBILITY: Query filter DTO for paginated branch directory reads (Rule 17, Rule 92, Rule 94).
// FLOW: SuperadminBranchesOverviewBranchDirectoryQueryService -> SuperadminBranchesOverviewFilterDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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
  @ApiProperty()
  declare page: number;
  @ApiProperty()
  declare limit: number;
  @ApiPropertyOptional()
  declare libraryId?: string;
  @ApiPropertyOptional()
  declare status?: BranchOperatingStatus;
  @ApiPropertyOptional()
  declare search?: string;
  @ApiPropertyOptional()
  declare sortBy?: 'id' | 'code' | 'name' | 'city' | 'status' | 'createdAt' | 'updatedAt';
  @ApiPropertyOptional()
  declare sortOrder?: 'ASC' | 'DESC';
  @ApiPropertyOptional()
  declare format?: 'json' | 'rag';
}

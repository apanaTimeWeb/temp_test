// RESPONSIBILITY: Request/response contract for usage-overview (filter); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsageOverviewUsageListQueryService -> SuperadminUsageOverviewFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_USAGE_OVERAGE_POLICIES } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';

export const SuperadminUsageOverviewFilterSchema = z.object({
  search: z.string().trim().max(120).optional(),
  overagePolicy: z.enum([...SUPERADMIN_USAGE_OVERAGE_POLICIES, 'ALL']).optional(),
  hasPendingRequest: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  format: z.enum(['json', 'rag']).optional(),
});

export class SuperadminUsageOverviewFilterDto {
  @ApiPropertyOptional()
  search?: string;
  @ApiPropertyOptional()
  overagePolicy?: (typeof SUPERADMIN_USAGE_OVERAGE_POLICIES)[number] | 'ALL';
  @ApiPropertyOptional()
  hasPendingRequest?: boolean;
  page = 1;
  limit = 20;
  @ApiPropertyOptional()
  format?: 'json' | 'rag';
}

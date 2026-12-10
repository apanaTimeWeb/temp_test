// RESPONSIBILITY: Request/response contract for features-overview (filter); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminFeaturesOverviewPlatformModuleStateQueryService -> SuperadminFeaturesOverviewFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_FEATURE_CATEGORIES } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';

export const SuperadminFeaturesOverviewFilterSchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.enum([...SUPERADMIN_FEATURE_CATEGORIES, 'all']).optional(),
  format: z.enum(['json', 'rag']).optional(),
});

export class SuperadminFeaturesOverviewFilterDto {
  @ApiPropertyOptional()
  search?: string;
  @ApiPropertyOptional()
  category?: (typeof SUPERADMIN_FEATURE_CATEGORIES)[number] | 'all';
  @ApiPropertyOptional()
  format?: 'json' | 'rag';
}

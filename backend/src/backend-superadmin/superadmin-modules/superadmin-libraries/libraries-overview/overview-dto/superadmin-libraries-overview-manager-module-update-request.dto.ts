import { ApiPropertyOptional } from '@nestjs/swagger';
// RESPONSIBILITY: Request DTO for toggling manager module access on a library tenant (Rule 3 & Rule 116).
// FLOW: CommandController -> superadmin-libraries-overview-manager-module-update-request.dto.ts -> ManagerModuleUpdateService.

import { z } from 'zod';

export const ManagerModuleUpdateRequestSchema = z
  .object({
    adminPanelEnabled: z.boolean().optional(),
    managerModules: z
      .object({
        attendance: z.boolean().optional(),
        qr_scanner: z.boolean().optional(),
        seats_matrix: z.boolean().optional(),
        lockers: z.boolean().optional(),
        fee_collection: z.boolean().optional(),
        renewals: z.boolean().optional(),
        daily_settlement: z.boolean().optional(),
        expenses: z.boolean().optional(),
        whatsapp: z.boolean().optional(),
        id_card: z.boolean().optional(),
        complaints: z.boolean().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

/**
 * Strongly-typed request DTO for updating `adminPanelEnabled` and `managerModules` flags.
 */
export class SuperadminLibrariesOverviewManagerModuleUpdateRequestDto {
  @ApiPropertyOptional()
  declare adminPanelEnabled?: boolean;
  @ApiPropertyOptional()
  declare managerModules?: Readonly<Record<string, boolean | undefined>>;
}

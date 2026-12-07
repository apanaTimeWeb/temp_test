// RESPONSIBILITY: Request DTO and Zod schema for audited branch manager transfer (Rule 3, Rule 30, Rule 116).
// FLOW: CommandController -> superadmin-branches-overview-manager-transfer-request.dto.ts -> ManagerTransferService.

import { z } from 'zod';

export const ManagerTransferRequestSchema = z
  .object({
    branchId: z.string().uuid(),
    newManagerName: z.string().trim().min(2).max(120),
    newManagerEmail: z.string().trim().email().max(254),
    newManagerPhone: z.string().trim().min(10).max(24),
    reason: z.string().trim().min(5).max(500),
  })
  .strict();

export class SuperadminBranchesOverviewManagerTransferRequestDto {
  declare branchId: string;
  declare newManagerName: string;
  declare newManagerEmail: string;
  declare newManagerPhone: string;
  declare reason: string;
}

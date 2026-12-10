import { ApiProperty } from '@nestjs/swagger';
// RESPONSIBILITY: Request DTO and Zod schema for adding a branch during library creation/overview (Rule 3 & Rule 116).
// FLOW: CommandController -> superadmin-libraries-overview-branch-add-request.dto.ts -> BranchAddService.

import { z } from 'zod';

export const LibraryBranchAddRequestSchema = z
  .object({
    branchName: z.string().trim().min(2).max(120),
    branchCode: z.string().trim().min(2).max(32),
    branchAddress: z.string().trim().min(5).max(300),
    contactNumber: z.string().trim().min(7).max(24),
    branchEmail: z.string().trim().email().max(254),
    capacitySeats: z.number().int().min(1).max(10_000),
    hasAirConditioning: z.boolean().default(false),
    hasLockers: z.boolean().default(false),
  })
  .strict();

/**
 * Strongly-typed request DTO for adding a branch under a library tenant.
 */
export class SuperadminLibrariesOverviewBranchAddRequestDto {
  @ApiProperty()
  declare branchName: string;
  @ApiProperty()
  declare branchCode: string;
  @ApiProperty()
  declare branchAddress: string;
  @ApiProperty()
  declare contactNumber: string;
  @ApiProperty()
  declare branchEmail: string;
  @ApiProperty()
  declare capacitySeats: number;
  @ApiProperty()
  declare hasAirConditioning: boolean;
  @ApiProperty()
  declare hasLockers: boolean;
}

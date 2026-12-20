// RESPONSIBILITY: Request DTO and Zod schema for saving onboarding setup wizard step (Rule 3 & Rule 116).
// FLOW: SuperadminLibrariesOnboardingSetupOnboardingSaveService -> SuperadminLibrariesOnboardingSetupOnboardingSaveRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

export const OnboardingSaveRequestSchema = z
  .object({
    libraryId: z.string().uuid(),
    step: z.number().int().min(1).max(5),
    branchDetails: z
      .object({
        name: z.string().trim().min(2).max(120),
        address: z.string().trim().min(5).max(300),
        city: z.string().trim().min(2).max(80),
        gst: z.string().trim().max(32).optional(),
      })
      .strict()
      .optional(),
    shifts: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(80),
            start: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
            end: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
          })
          .strict(),
      )
      .min(1)
      .max(100)
      .optional(),
    seats: z
      .object({
        count: z.number().int().min(1).max(9999),
        prefix: z.string().trim().min(1).max(3),
      })
      .strict()
      .optional(),
    plans: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(80),
            days: z.number().int().min(1),
            price: z.number().min(0),
          })
          .strict(),
      )
      .min(1)
      .max(100)
      .optional(),
  })
  .strict();

export class SuperadminLibrariesOnboardingSetupOnboardingSaveRequestDto {
  @ApiProperty()
  declare libraryId: string;
  @ApiProperty()
  declare step: number;
  @ApiPropertyOptional()
  declare branchDetails?: { name: string; address: string; city: string; gst?: string };
  @ApiPropertyOptional()
  declare shifts?: readonly { name: string; start: string; end: string }[];
  @ApiPropertyOptional()
  declare seats?: { count: number; prefix: string };
  @ApiPropertyOptional()
  declare plans?: readonly { name: string; days: number; price: number }[];
}

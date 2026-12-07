import { z } from 'zod';

export const PublicAuthPasswordRecoveryRequestSchema = z
  .object({
    identity: z.string().trim().min(1),
  })
  .strict();

export class PublicAuthPasswordRecoveryRequestDto {
  /** User email or registered phone identifier. */
  declare identity: string;
}

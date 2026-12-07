import { z } from 'zod';

export const PublicAuthPasswordResetRequestSchema = z
  .object({
    otp: z.string().length(6).regex(/^\d{6}$/),
    newPassword: z
      .string()
      .min(8)
      .regex(/[A-Z]/)
      .regex(/[0-9]/),
  })
  .strict();

export class PublicAuthPasswordResetRequestDto {
  declare otp: string;
  declare newPassword: string;
}

import { z } from 'zod';

export const PublicAuthRegistrationRequestSchema = z
  .object({
    ownerName: z.string().trim().min(2),
    libraryName: z.string().trim().min(2),
    email: z.string().trim().email(),
    phone: z.string().trim().regex(/^\+91\s?\d{10}$/),
    password: z
      .string()
      .min(8)
      .regex(/[A-Z]/)
      .regex(/[0-9]/),
  })
  .strict();

export class PublicAuthRegistrationRequestDto {
  declare ownerName: string;
  declare libraryName: string;
  declare email: string;
  declare phone: string;
  declare password: string;
}

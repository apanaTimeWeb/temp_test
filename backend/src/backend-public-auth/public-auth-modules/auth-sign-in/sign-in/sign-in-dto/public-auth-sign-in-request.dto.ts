import { z } from 'zod';

export const PublicAuthRoleIds = ['superadmin', 'admin', 'manager'] as const;
export type PublicAuthRole = (typeof PublicAuthRoleIds)[number];

export const PublicAuthSignInRequestSchema = z
  .object({
    email: z.string().trim().min(1),
    password: z.string().min(1),
    role: z.enum(PublicAuthRoleIds),
  })
  .strict();

export class PublicAuthSignInRequestDto {
  /** User email or identifier. */
  declare email: string;
  /** Plaintext password verified against scrypt digest. */
  declare password: string;
  /** Navigation context role (`superadmin` | `admin` | `manager`); server RBAC remains authoritative. */
  declare role: PublicAuthRole;
}

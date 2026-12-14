import { z } from 'zod';

export const ManagerSettingsSecuritySettingsSchema = z.object({
  profile: z.record(z.string(), z.unknown()).optional(),
  mfaRequired: z.boolean().optional(),
  twoFactor: z.record(z.string(), z.unknown()).optional(),
  activeSessions: z.array(z.record(z.string(), z.unknown())).optional(),
  loginHistory: z.array(z.record(z.string(), z.unknown())).optional(),
}).passthrough();

export const ManagerSettingsSecurityPasswordChangeResponseSchema = z.object({
  updated: z.boolean(),
  mustChangePassword: z.boolean(),
}).passthrough();

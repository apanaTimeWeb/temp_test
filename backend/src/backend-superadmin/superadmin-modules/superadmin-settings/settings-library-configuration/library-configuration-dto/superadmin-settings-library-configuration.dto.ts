// RESPONSIBILITY: Zod input validation schema and inferred DTO type for settings-library-configuration.
// FLOW: controller/service -> superadmin-settings-library-configuration.dto.ts

import { z } from 'zod';

import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-constants/superadmin-settings-library-configuration-constants.js';

const { VALIDATION, ALLOWED_CHANNELS, DATA_IMAGE_REGEX } =
  SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS;

const safeImageDataUrlSchema = z
  .string()
  .trim()
  .max(VALIDATION.MAX_IMAGE_DATA_URL_LENGTH, 'Image payload exceeds maximum allowed size.')
  .refine((value) => value.startsWith('https://') || DATA_IMAGE_REGEX.test(value), {
    message: 'Image URL must be a valid HTTPS URL or base64 PNG/JPG/WEBP/SVG image data URL.',
  });

export const SuperadminLibraryConfigurationDefaultsSchema = z
  .object({
    appName: z.string().trim().min(VALIDATION.MIN_NAME).max(VALIDATION.MAX_APP_NAME),
    primaryColor: z.string().trim().min(1),
    secondaryColor: z.string().trim().min(1),
    logoUrl: safeImageDataUrlSchema.nullable().optional(),
    logoFileName: z.string().trim().max(VALIDATION.MAX_FILE_NAME).nullable().optional(),
    gracePeriod: z.coerce.number().int().min(0).max(VALIDATION.MAX_DAYS),
    penaltyPerDay: z.coerce.number().min(0).max(VALIDATION.MAX_PENALTY),
    enableLateFees: z.boolean(),
    daysBefore: z.coerce.number().int().min(0).max(VALIDATION.MAX_DAYS),
    enableAutoSuspend: z.boolean(),
    enableAutoRestore: z.boolean(),
    upiId: z.string().trim().max(VALIDATION.MAX_UPI_ID),
    upiQrUrl: safeImageDataUrlSchema.nullable().optional(),
    upiQrFileName: z.string().trim().max(VALIDATION.MAX_FILE_NAME).nullable().optional(),
    acceptCash: z.boolean(),
    acceptUpi: z.boolean(),
    acceptCard: z.boolean(),
    acceptBank: z.boolean(),
    notificationsEnabled: z.boolean().optional(),
    notificationChannel: z.enum(ALLOWED_CHANNELS).optional(),
    notificationSenderId: z.string().trim().max(VALIDATION.MAX_SENDER_ID).nullable().optional(),
    libraryName: z.string().trim().min(VALIDATION.MIN_NAME).max(VALIDATION.MAX_LIBRARY_NAME),
    libraryTimezone: z.string().trim().min(1).max(80),
    libraryCurrency: z.string().trim().min(1).max(40),
  })
  .strict();

export type UpdateLibraryConfigurationDefaultsDto = z.infer<
  typeof SuperadminLibraryConfigurationDefaultsSchema
>;

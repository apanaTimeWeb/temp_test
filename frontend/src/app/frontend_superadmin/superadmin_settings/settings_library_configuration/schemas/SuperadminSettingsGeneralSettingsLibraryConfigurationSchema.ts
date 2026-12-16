// FLOW: Feature form/API boundary -> superadmin_settings/settings_library_configuration/schemas/SuperadminSettingsGeneralSettingsLibraryConfigurationSchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin System Settings Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

const safeImageDataUrlSchema = z
  .string()
  .trim()
  .max(400_000, 'Image payload exceeds maximum allowed size.')
  .refine(
    (value) =>
      value.startsWith('https://') ||
      /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(value),
    {
      message: 'Image URL must be a valid HTTPS URL or PNG/JPG/WEBP/SVG image.',
    },
  );

export const SuperadminSettingsGeneralSettingsLibraryConfigurationSchema = z.object(
  {
    appName: z
      .string({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .min(2, 'SUPERADMIN_SYSTEM.VALIDATION.APPLICATION_NAME_MUST_CONTAIN_AT_LEAST_2_CHARACTERS')
      .max(80, 'SUPERADMIN_SYSTEM.VALIDATION.APPLICATION_NAME_MUST_BE_80_CHARACTERS_OR_FEWER'),
    primaryColor: z
      .string({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .min(1, 'SUPERADMIN_SYSTEM.VALIDATION.PRIMARY_COLOR_TOKEN_IS_NOT_AVAILABLE'),
    secondaryColor: z
      .string({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .min(1, 'SUPERADMIN_SYSTEM.VALIDATION.ACCENT_COLOR_TOKEN_IS_NOT_AVAILABLE'),
    logoUrl: safeImageDataUrlSchema.nullable().optional(),
    logoFileName: z.string().trim().max(160).nullable().optional(),
    gracePeriod: z
      .number({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_NUMBER' })
      .int('SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_WHOLE_NUMBER')
      .min(0, 'SUPERADMIN_SYSTEM.VALIDATION.GRACE_PERIOD_CANNOT_BE_NEGATIVE')
      .max(365, 'SUPERADMIN_SYSTEM.VALIDATION.GRACE_PERIOD_CANNOT_EXCEED_ONE_YEAR'),
    penaltyPerDay: z
      .number({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_NUMBER' })
      .min(0, 'SUPERADMIN_SYSTEM.VALIDATION.PENALTY_CANNOT_BE_NEGATIVE')
      .max(1000000, 'SUPERADMIN_SYSTEM.VALIDATION.PENALTY_IS_ABOVE_THE_SAFE_PREVIEW_BOUND'),
    enableLateFees: z.boolean({ message: 'SUPERADMIN_SYSTEM.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE' }),
    daysBefore: z
      .number({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_NUMBER' })
      .int('SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_WHOLE_NUMBER')
      .min(0, 'SUPERADMIN_SYSTEM.VALIDATION.DAYS_BEFORE_SUSPENSION_CANNOT_BE_NEGATIVE')
      .max(365, 'SUPERADMIN_SYSTEM.VALIDATION.DAYS_BEFORE_SUSPENSION_CANNOT_EXCEED_ONE_YEAR'),
    enableAutoSuspend: z.boolean({ message: 'SUPERADMIN_SYSTEM.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE' }),
    enableAutoRestore: z.boolean({ message: 'SUPERADMIN_SYSTEM.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE' }),
    upiId: z
      .string({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .max(128, 'SUPERADMIN_SYSTEM.VALIDATION.UPI_ID_MUST_BE_128_CHARACTERS_OR_FEWER'),
    upiQrUrl: safeImageDataUrlSchema.nullable().optional(),
    upiQrFileName: z.string().trim().max(160).nullable().optional(),
    acceptCash: z.boolean({ message: 'SUPERADMIN_SYSTEM.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE' }),
    acceptUpi: z.boolean({ message: 'SUPERADMIN_SYSTEM.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE' }),
    acceptCard: z.boolean({ message: 'SUPERADMIN_SYSTEM.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE' }),
    acceptBank: z.boolean({ message: 'SUPERADMIN_SYSTEM.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE' }),
    notificationsEnabled: z.boolean().optional(),
    notificationChannel: z.enum(['EMAIL', 'SMS', 'WHATSAPP']).optional(),
    notificationSenderId: z.string().trim().max(120).nullable().optional(),
    libraryName: z
      .string({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .min(2, 'SUPERADMIN_SYSTEM.VALIDATION.LIBRARY_NAME_MUST_CONTAIN_AT_LEAST_2_CHARACTERS_4A216B')
      .max(120, 'SUPERADMIN_SYSTEM.VALIDATION.LIBRARY_NAME_MUST_BE_120_CHARACTERS_OR_FEWER'),
    libraryTimezone: z
      .string({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .min(1, 'SUPERADMIN_SYSTEM.VALIDATION.TIMEZONE_IS_REQUIRED')
      .max(80, 'SUPERADMIN_SYSTEM.VALIDATION.TIMEZONE_MUST_BE_80_CHARACTERS_OR_FEWER'),
    libraryCurrency: z
      .string({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .min(1, 'SUPERADMIN_SYSTEM.VALIDATION.CURRENCY_IS_REQUIRED')
      .max(40, 'SUPERADMIN_SYSTEM.VALIDATION.CURRENCY_MUST_BE_40_CHARACTERS_OR_FEWER'),
  },
  { message: 'SUPERADMIN_SYSTEM.VALIDATION.PROVIDE_VALID_FORM_DATA' },
);

export const SuperadminLibraryConfigurationRecordSchema =
  SuperadminSettingsGeneralSettingsLibraryConfigurationSchema.extend({
    updatedAt: z.string().optional(),
  });

export const NotificationConnectionStatusSchema = z.object({
  connected: z.boolean(),
  activeProvidersCount: z.coerce.number().int().nonnegative().default(0),
  channel: z.string().default('EMAIL'),
  checkedAt: z.string().optional(),
});

export type SuperadminSystemSettingsFormValues = z.infer<
  typeof SuperadminSettingsGeneralSettingsLibraryConfigurationSchema
>;
export type SuperadminLibraryConfigurationRecordDto = z.infer<
  typeof SuperadminLibraryConfigurationRecordSchema
>;
export type NotificationConnectionStatusDto = z.infer<typeof NotificationConnectionStatusSchema>;

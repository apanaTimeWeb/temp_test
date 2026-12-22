// RESPONSIBILITY: Zod input validation schema and inferred DTO type for settings-branding.
// FLOW: controller/service -> superadmin-settings-branding.dto.ts

import { z } from 'zod';

import { SUPERADMIN_SETTINGS_BRANDING_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-constants/superadmin-settings-branding-constants.js';

const { VALIDATION, HEX_COLOR_REGEX, DATA_IMAGE_REGEX } = SUPERADMIN_SETTINGS_BRANDING_CONSTANTS;

const sixDigitHex = z.string().trim().regex(HEX_COLOR_REGEX);

const safeLogoUrlSchema = z
  .string()
  .trim()
  .max(VALIDATION.MAX_LOGO_DATA_URL_LENGTH, 'Logo payload exceeds maximum allowed size.')
  .refine(
    (value) => value.startsWith('https://') || DATA_IMAGE_REGEX.test(value),
    {
      message: 'logoUrl must be a valid HTTPS URL or base64 PNG/JPG/WEBP/SVG image data URL.',
    },
  );

export const SuperadminSettingsBrandingSchema = z
  .object({
    libraryName: z.string().trim().min(VALIDATION.MIN_LIBRARY_NAME).max(VALIDATION.MAX_LIBRARY_NAME),
    tagline: z.string().trim().max(VALIDATION.MAX_TAGLINE),
    primaryColor: sixDigitHex,
    accentColor: sixDigitHex,
    logoUrl: safeLogoUrlSchema.nullable().optional(),
    logoFileName: z.string().trim().max(VALIDATION.MAX_LOGO_FILE_NAME).nullable().optional(),
  })
  .strict();

export type UpdateBrandingSettingsDto = z.infer<typeof SuperadminSettingsBrandingSchema>;

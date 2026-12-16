// FLOW: Feature form/API boundary -> superadmin_settings/settings_branding/schemas/SuperadminSettingsBrandingSchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin System Branding Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

const sixDigitHexColor = z
  .string({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_SIX_DIGIT_HEXADECIMAL_COLOR_SUCH_AS_FACC15');

const safeLogoUrlSchema = z
  .string()
  .trim()
  .max(400_000, 'Logo payload exceeds maximum allowed size.')
  .refine(
    (value) =>
      value.startsWith('https://') ||
      /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(value),
    {
      message: 'Logo must be a valid PNG, JPG, WEBP, or SVG image.',
    },
  );

export const SuperadminSettingsBrandingSchema = z.object(
  {
    libraryName: z
      .string({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .min(2, 'SUPERADMIN_SYSTEM.VALIDATION.LIBRARY_NAME_MUST_CONTAIN_AT_LEAST_2_CHARACTERS_A2AAB9')
      .max(80, 'SUPERADMIN_SYSTEM.VALIDATION.LIBRARY_NAME_MUST_BE_80_CHARACTERS_OR_FEWER'),
    tagline: z
      .string({ message: 'SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .max(120, 'SUPERADMIN_SYSTEM.VALIDATION.TAGLINE_MUST_BE_120_CHARACTERS_OR_FEWER'),
    primaryColor: sixDigitHexColor,
    accentColor: sixDigitHexColor,
    logoUrl: safeLogoUrlSchema.nullable().optional(),
    logoFileName: z.string().trim().max(160).nullable().optional(),
  },
  { message: 'SUPERADMIN_SYSTEM.VALIDATION.PROVIDE_VALID_FORM_DATA' },
);

export const SuperadminSettingsBrandingRecordSchema = SuperadminSettingsBrandingSchema.extend({
  updatedAt: z.string().optional(),
});

export type SuperadminSystemBrandingFormValues = z.infer<typeof SuperadminSettingsBrandingSchema>;
export type SuperadminSettingsBrandingRecordDto = z.infer<typeof SuperadminSettingsBrandingRecordSchema>;

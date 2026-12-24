// FLOW: Feature form/API boundary -> superadmin_communication/communication_notices/schemas/SuperadminCommunicationNoticesNoticeSchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin Communication Notice Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

const SuperadminCommunicationIsoDateSchema = z.string({
  required_error: 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_TEXT_VALUE',
  invalid_type_error: 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_TEXT_VALUE',
}).regex(/^\d{4}-\d{2}-\d{2}$/, 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_DATE').refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_REAL_CALENDAR_DATE');

export const SUPERADMIN_NOTICE_CATEGORY_OPTIONS = [
  'Operational Bulletin',
  'Maintenance',
  'Security Alert',
  'Billing Notice',
  'Feature Update',
  'Policy Change',
] as const;

export const SuperadminCommunicationNoticeSchema = z.object({
  title: z.string({
    required_error: 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_TEXT_VALUE',
    invalid_type_error: 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_TEXT_VALUE',
  }).trim().min(3, 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_NOTICE_TITLE_WITH_AT_LEAST_3_CHARACTERS').max(120, 'SUPERADMIN_COMMUNICATION.VALIDATION.TITLE_MUST_BE_120_CHARACTERS_OR_FEWER'),
  message: z.string({
    required_error: 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_TEXT_VALUE',
    invalid_type_error: 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_TEXT_VALUE',
  }).trim().min(5, 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_NOTICE_MESSAGE_WITH_AT_LEAST_5_CHARACTERS').max(4000, 'SUPERADMIN_COMMUNICATION.VALIDATION.MESSAGE_MUST_BE_4_000_CHARACTERS_OR_FEWER'),
  validTill: SuperadminCommunicationIsoDateSchema,
  priority: z.enum(['STANDARD', 'URGENT', 'EMERGENCY']).default('STANDARD'),
  category: z.string().trim().min(2).max(60).default('Operational Bulletin'),
  audienceScope: z.enum(['ALL_LIBRARIES', 'SPECIFIC_LIBRARIES']).default('ALL_LIBRARIES'),
  targetLibraryIds: z.array(z.string().uuid()).max(200).default([]),
  targetRoles: z.array(z.enum(['ADMIN', 'MANAGER'])).min(1, 'SUPERADMIN_COMMUNICATION.VALIDATION.SELECT_AT_LEAST_ONE_ROLE').default(['ADMIN', 'MANAGER']),
  deliveryChannels: z.array(z.enum(['IN_APP', 'WHATSAPP'])).min(1, 'SUPERADMIN_COMMUNICATION.VALIDATION.SELECT_AT_LEAST_ONE_CHANNEL').default(['IN_APP']),
}).superRefine((data, ctx) => {
  if (data.audienceScope === 'SPECIFIC_LIBRARIES' && data.targetLibraryIds.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['targetLibraryIds'],
      message: 'SUPERADMIN_COMMUNICATION.VALIDATION.SELECT_AT_LEAST_ONE_LIBRARY',
    });
  }
});

/**
 * Defines the public SuperadminCommunicationNoticeFormValues contract for communication notices.
 */
export type SuperadminCommunicationNoticeFormValues = z.infer<typeof SuperadminCommunicationNoticeSchema>;

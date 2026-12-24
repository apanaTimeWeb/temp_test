// FLOW: Feature form/API boundary -> superadmin_communication/communication_notices/schemas/SuperadminCommunicationNoticesSchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin Communication Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

const SuperadminCommunicationIdentifierSchema = z.union([
  z.string({ required_error: 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_TEXT_VALUE' }),
  z.number({ required_error: 'SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_NUMBER' }),
]).transform(String);

export const SuperadminCommunicationNoticeResponseSchema = z.object({
  id: SuperadminCommunicationIdentifierSchema,
  title: z.string().optional(),
  message: z.string().optional(),
  priority: z.enum(['STANDARD', 'URGENT', 'EMERGENCY']).optional(),
  category: z.string().optional(),
  postedBy: z.string().nullable().optional(),
  postedByName: z.string().nullable().optional(),
  status: z.string().optional(),
  createdAt: z.string().optional(),
  validTill: z.string().optional(),
  lastBroadcastAt: z.string().nullable().optional(),
  targetLibrariesCount: z.number().optional(),
  audienceScope: z.enum(['ALL_LIBRARIES', 'SPECIFIC_LIBRARIES']).optional(),
  targetLibraryIds: z.array(z.string()).optional(),
  targetRoles: z.array(z.enum(['ADMIN', 'MANAGER'])).optional(),
  deliveryChannels: z.array(z.enum(['IN_APP', 'WHATSAPP'])).optional(),
  inAppBellSynced: z.boolean().optional(),
}).passthrough();

export const SuperadminCommunicationTargetLibrariesResponseSchema = z.array(
  z.object({
    id: SuperadminCommunicationIdentifierSchema,
    name: z.string(),
    code: z.string().optional(),
    city: z.string().optional(),
    status: z.string().optional(),
  }).passthrough(),
);

export const SuperadminCommunicationNoticesResponseSchema = z.array(SuperadminCommunicationNoticeResponseSchema);

export const SuperadminCommunicationNoticeDeleteResponseSchema = z.object({
  id: SuperadminCommunicationIdentifierSchema,
  deleted: z.boolean().optional(),
}).passthrough();

export const SuperadminCommunicationMutationEnvelopeSchema = z.object({
  success: z.boolean().optional(),
  message: z.string().optional(),
  data: z.unknown().optional(),
}).passthrough();

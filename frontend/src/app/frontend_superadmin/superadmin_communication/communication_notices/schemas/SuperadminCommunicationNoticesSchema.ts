// FLOW: Feature form/API boundary -> superadmin_communication/communication_notices/schemas/SuperadminCommunicationNoticesSchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin Communication Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

const SuperadminCommunicationIdentifierSchema = z.union([
  z.string({ required_error: "SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_TEXT_VALUE" }),
  z.number({ required_error: "SUPERADMIN_COMMUNICATION.VALIDATION.ENTER_A_VALID_NUMBER" })
]).transform(String);

export const SuperadminCommunicationNoticeResponseSchema = z.object({
  id: SuperadminCommunicationIdentifierSchema,
  title: z.string().optional(),
  message: z.string().optional(),
  postedBy: z.string().optional(),
  status: z.string().optional(),
  createdAt: z.string().optional(),
  validTill: z.string().optional(),
  lastBroadcastAt: z.string().optional(),
}).passthrough();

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

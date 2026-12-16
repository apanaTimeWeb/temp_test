import type {
  Template,
  TemplateDispatchChannel,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { z } from 'zod';

const RawWhatsappTemplateSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  templateKey: z.string().nullable().optional(),
  label: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  icon: z.string().nullable().optional(),
  body: z.string().optional().default(''),
  dispatchChannel: z.string().nullable().optional(),
  dispatchMode: z.string().nullable().optional(),
  renderedPreview: z.string().nullable().optional(),
}).passthrough();

function normalizeDispatchChannel(raw: string | null | undefined): TemplateDispatchChannel | undefined {
  if (!raw) return undefined;
  const lower = raw.trim().toLowerCase();
  if (lower === 'auto_api_single' || lower === 'api') return 'auto_api_single';
  if (lower === 'manual_free_web' || lower === 'web') return 'manual_free_web';
  return undefined;
}

function normalizeTemplate(row: z.infer<typeof RawWhatsappTemplateSchema>): Template {
  return {
    id: row.id,
    templateKey: row.templateKey ?? undefined,
    label: row.label ?? row.title ?? '',
    icon: row.icon ?? 'message-square',
    body: row.body,
    dispatchChannel: normalizeDispatchChannel(row.dispatchChannel ?? row.dispatchMode),
  };
}

export const ManagerWhatsappTemplateItemSchema = RawWhatsappTemplateSchema.transform(normalizeTemplate);

export const ManagerWhatsappTemplatesListSchema = z
  .union([
    z.array(RawWhatsappTemplateSchema),
    z.object({ items: z.array(RawWhatsappTemplateSchema) }).passthrough(),
  ])
  .transform((payload): Template[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map(normalizeTemplate);
  });

export const ManagerWhatsappTemplatePreviewSchema = RawWhatsappTemplateSchema.transform((row) => ({
  ...normalizeTemplate(row),
  renderedPreview: row.renderedPreview ?? row.body,
}));

export const ManagerWhatsappTemplateTestResponseSchema = z.object({
  logId: z.string().optional(),
  templateId: z.string().optional(),
  phone: z.string(),
  message: z.string().optional(),
  status: z.string().optional(),
}).passthrough();

export type ManagerWhatsappTemplatePreviewResult = z.infer<typeof ManagerWhatsappTemplatePreviewSchema>;
export type ManagerWhatsappTemplateTestResult = z.infer<typeof ManagerWhatsappTemplateTestResponseSchema>;

import type {
  Template,
  TemplateDispatchChannel,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { z } from 'zod';

const RawWhatsappTemplateSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  label: z.string().optional(),
  title: z.string().optional(),
  icon: z.string().nullable().optional(),
  body: z.string().optional().default(''),
  dispatchChannel: z.string().optional(),
  dispatchMode: z.string().optional(),
  renderedPreview: z.string().optional(),
}).passthrough();

function normalizeDispatchChannel(raw: string | undefined): TemplateDispatchChannel | undefined {
  if (!raw) return undefined;
  const lower = raw.trim().toLowerCase();
  if (lower === 'auto_api_single' || lower === 'api') return 'auto_api_single';
  if (lower === 'manual_free_web' || lower === 'web') return 'manual_free_web';
  return undefined;
}

function normalizeTemplate(row: z.infer<typeof RawWhatsappTemplateSchema>): Template {
  return {
    id: row.id,
    label: row.label ?? row.title ?? '',
    icon: row.icon ?? 'message-square',
    body: row.body,
    dispatchChannel: normalizeDispatchChannel(row.dispatchChannel ?? row.dispatchMode),
  };
}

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

export type ManagerWhatsappTemplatePreviewResult = z.infer<typeof ManagerWhatsappTemplatePreviewSchema>;

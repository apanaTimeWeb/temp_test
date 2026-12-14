import type { WaLog } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';
import { z } from 'zod';

const RawWhatsappLogSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  dateTime: z.string().optional(),
  createdAt: z.string().optional(),
  student: z.string().optional(),
  studentName: z.string().nullable().optional(),
  phone: z.string().optional(),
  recipientPhone: z.string().optional(),
  type: z.string().optional(),
  messageType: z.string().optional(),
  channelType: z.string().optional(),
  dispatchMode: z.string().optional(),
  message: z.string().optional(),
  messageContent: z.string().optional(),
  status: z.string().optional().default('Sent'),
  error: z.string().optional(),
  errorMessage: z.string().nullable().optional(),
}).passthrough();

function normalizeType(raw: string | undefined): WaLog['type'] {
  const lower = (raw ?? 'notice').trim().toLowerCase();
  if (lower === 'welcome' || lower === 'fee_reminder' || lower === 'receipt' || lower === 'notice' || lower === 'renewal') {
    return lower;
  }
  return 'notice';
}

function normalizeStatus(raw: string): WaLog['status'] {
  const lower = raw.trim().toLowerCase();
  if (lower === 'delivered') return 'Delivered';
  if (lower === 'pending' || lower === 'queued') return 'Pending';
  if (lower === 'failed' || lower === 'error') return 'Failed';
  return 'Sent';
}

function normalizeRow(row: z.infer<typeof RawWhatsappLogSchema>): WaLog {
  return {
    id: row.id,
    dateTime: row.dateTime ?? row.createdAt ?? '',
    student: row.student ?? row.studentName ?? '',
    phone: row.phone ?? row.recipientPhone ?? '',
    type: normalizeType(row.type ?? row.messageType),
    channelType: row.channelType ?? row.dispatchMode,
    message: row.message ?? row.messageContent ?? '',
    status: normalizeStatus(row.status),
    error: row.error ?? row.errorMessage ?? undefined,
  };
}

export const ManagerWhatsappLogItemSchema = RawWhatsappLogSchema.transform(normalizeRow);

export const ManagerWhatsappLogsListSchema = z
  .union([
    z.array(RawWhatsappLogSchema),
    z.object({ items: z.array(RawWhatsappLogSchema) }).passthrough(),
  ])
  .transform((payload): WaLog[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map(normalizeRow);
  });

export const ManagerWhatsappLogsExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerWhatsappLogsExportCsvResult = z.infer<typeof ManagerWhatsappLogsExportCsvSchema>;

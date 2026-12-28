// RESPONSIBILITY: Role-aware best-effort audit helper posting manual WhatsApp Web clicks to Manager or Admin whatsapp-logs API.
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export type WhatsappLogPortal = 'manager' | 'admin';

export interface ManualWhatsappLogInput {
  readonly recipientPhone: string;
  readonly messageContent: string;
  readonly messageType?: string;
  readonly memberId?: string;
  readonly branchId?: string;
  readonly status?: 'QUEUED' | 'SENT';
  readonly portal?: WhatsappLogPortal;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveWhatsappLogEndpoint(portal: WhatsappLogPortal): string {
  return portal === 'admin'
    ? '/api/v1/admin/communication/whatsapp/logs'
    : '/api/v1/manager/communication/whatsapp-logs';
}

/** Records a manual click-to-chat WhatsApp send and resolves true only if the audit API confirms persistence. */
export async function recordManualWhatsappDispatchAsync(input: ManualWhatsappLogInput): Promise<boolean> {
  const digits = input.recipientPhone.replace(/\D/g, '').slice(-15);
  const content = input.messageContent.trim().slice(0, 2000);
  if (digits.length < 7 || !content) return false;

  const portal: WhatsappLogPortal = input.portal ?? 'manager';
  const payload: Record<string, unknown> = {
    recipientPhone: digits,
    messageContent: content,
    messageType: (input.messageType ?? 'notice').trim().slice(0, 32) || 'notice',
    // INF-12: Clicking a wa.me link does not guarantee delivery; default to QUEUED honestly for both portals.
    status: input.status ?? 'QUEUED',
  };
  if (portal === 'admin') payload.dispatchMode = 'MANUAL_FREE_WEB';
  if (input.memberId && UUID_RE.test(input.memberId)) payload.memberId = input.memberId;
  if (input.branchId && UUID_RE.test(input.branchId)) payload.branchId = input.branchId;

  try {
    const res = await apiFetch(resolveWhatsappLogEndpoint(portal), {
      method: 'POST',
      idempotencyKey: createIdempotencyKey(),
      body: JSON.stringify(payload),
    });
    return Boolean(res && typeof res === 'object' && 'success' in res && res.success);
  } catch {
    // Non-blocking audit log: opening WhatsApp Web must never fail if audit endpoint rejects.
    return false;
  }
}

/** Records a manual click-to-chat WhatsApp send without blocking or failing the caller UI. */
export function recordManualWhatsappDispatch(input: ManualWhatsappLogInput): void {
  void recordManualWhatsappDispatchAsync(input);
}

/** Admin-portal convenience wrapper targeting POST /api/v1/admin/communication/whatsapp/logs. */
export function recordAdminManualWhatsappDispatch(input: Omit<ManualWhatsappLogInput, 'portal'>): void {
  void recordManualWhatsappDispatchAsync({ ...input, portal: 'admin' });
}

/** Async Admin-portal convenience wrapper resolving true only if the Admin audit API persists the log. */
export function recordAdminManualWhatsappDispatchAsync(input: Omit<ManualWhatsappLogInput, 'portal'>): Promise<boolean> {
  return recordManualWhatsappDispatchAsync({ ...input, portal: 'admin' });
}

import type { Notice, NoticePriority } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';

/** Format a local calendar Date as YYYY-MM-DD without UTC day-shift. */
export function formatLocalNoticeDateIso(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function getAdminCommunicationNoticeStatus(validTill: string): 'Active' | 'Expired' {
  const today = formatLocalNoticeDateIso();
  return validTill.slice(0, 10) >= today ? 'Active' : 'Expired';
}

export function normalizeNoticePriority(priority?: string | null): NoticePriority {
  const normalized = (priority ?? 'STANDARD').trim().toUpperCase();
  if (normalized === 'EMERGENCY') return 'EMERGENCY';
  if (normalized === 'URGENT' || normalized === 'IMPORTANT') return 'URGENT';
  return 'STANDARD';
}

export function mapApiNoticesToUi(
  rows: ReadonlyArray<{
    id: string | number;
    branchId?: string;
    title: string;
    message: string;
    createdAt: string;
    validTill: string;
    branchName?: string | null;
    channels?: string[] | null;
    priority?: string;
  }>,
): Notice[] {
  return rows.map((n) => {
    const normalizedChannels = (n.channels ?? [])
      .map((ch) => ch.toLowerCase())
      .filter((ch): ch is 'whatsapp' | 'email' | 'sms' => ch === 'whatsapp' || ch === 'email' || ch === 'sms');
    const priority = normalizeNoticePriority(n.priority);
    const isEmerg = priority === 'EMERGENCY';
    return {
      id: String(n.id),
      branchId: n.branchId,
      title: n.title,
      message: n.message,
      postedBy: 'Admin',
      postedDate: n.createdAt.slice(0, 10),
      validTill: n.validTill.slice(0, 10),
      targetBranch: n.branchName ?? 'All Branches',
      channels: normalizedChannels.length > 0 ? normalizedChannels : undefined,
      priority,
      isEmergency: isEmerg,
      status: getAdminCommunicationNoticeStatus(n.validTill),
    };
  });
}

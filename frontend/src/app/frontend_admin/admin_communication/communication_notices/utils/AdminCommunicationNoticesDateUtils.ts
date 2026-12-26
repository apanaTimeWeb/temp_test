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
    branchId?: string | null;
    audienceScope?: string | null;
    createdByName?: string | null;
    title: string;
    message: string;
    createdAt: string;
    validTill: string;
    branchName?: string | null;
    superadminNoticeId?: string | null;
    channels?: string[] | null;
    priority?: string;
    isPinned?: boolean;
    status?: string;
    readCount?: number;
  }>,
): Notice[] {
  return rows.map((n) => {
    const normalizedChannels = (n.channels ?? [])
      .map((ch) => ch.toLowerCase())
      .filter((ch): ch is 'in_app' | 'push' | 'whatsapp' | 'email' | 'sms' => ch === 'in_app' || ch === 'push' || ch === 'whatsapp' || ch === 'email' || ch === 'sms');
    const priority = normalizeNoticePriority(n.priority);
    const isEmerg = priority === 'EMERGENCY';
    const isAllBranches = n.audienceScope === 'ALL_BRANCHES' || n.branchId === null;
    return {
      id: String(n.id),
      branchId: n.branchId ?? null,
      superadminNoticeId: n.superadminNoticeId ?? null,
      audienceScope: isAllBranches ? 'ALL_BRANCHES' : 'SINGLE_BRANCH',
      title: n.title,
      message: n.message,
      postedBy: n.createdByName?.trim() || '—',
      postedDate: n.createdAt.slice(0, 10),
      validTill: n.validTill.slice(0, 10),
      targetBranch: isAllBranches ? 'All Branches' : (n.branchName ?? 'All Branches'),
      channels: normalizedChannels.length > 0 ? normalizedChannels : undefined,
      priority,
      isEmergency: isEmerg,
      ...(typeof n.isPinned === 'boolean' ? { isPinned: n.isPinned } : {}),
      ...(n.status ? { lifecycleStatus: n.status } : {}),
      ...(typeof n.readCount === 'number' ? { readCount: n.readCount } : {}),
      status: getAdminCommunicationNoticeStatus(n.validTill),
    };
  });
}

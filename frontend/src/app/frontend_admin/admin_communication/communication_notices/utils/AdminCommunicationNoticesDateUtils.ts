import type { Notice } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';

export function getAdminCommunicationNoticeStatus(validTill: string): 'Active' | 'Expired' {
  const today = new Date().toISOString().slice(0, 10);
  return validTill >= today ? 'Active' : 'Expired';
}

export function mapApiNoticesToUi(
  rows: ReadonlyArray<{
    id: string | number;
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
    const isEmerg = n.priority === 'URGENT';
    return {
      id: String(n.id),
      title: n.title,
      message: n.message,
      postedBy: 'Admin',
      postedDate: n.createdAt.slice(0, 10),
      validTill: n.validTill.slice(0, 10),
      targetBranch: n.branchName ?? 'All Branches',
      channels: normalizedChannels.length > 0 ? normalizedChannels : undefined,
      priority: isEmerg ? 'EMERGENCY' : n.priority === 'IMPORTANT' ? 'URGENT' : 'STANDARD',
      isEmergency: isEmerg,
      status: getAdminCommunicationNoticeStatus(n.validTill),
    };
  });
}

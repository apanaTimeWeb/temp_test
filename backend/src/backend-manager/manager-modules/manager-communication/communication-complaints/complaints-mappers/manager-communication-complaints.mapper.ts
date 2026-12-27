// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-complaints (Rule 89).
// FLOW: repositories -> ManagerCommunicationComplaintsMapper -> ManagerCommunicationComplaintDomain

import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';

export function maskComplaintPhoneForList(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `••••••${digits.slice(-4)}`;
}

export class ManagerCommunicationComplaintsMapper {
  static toDomain(row: ManagerCommunicationComplaintDomain): ManagerCommunicationComplaintDomain {
    const isAnon = Boolean(row.anonymous);
    return {
      ...row,
      anonymous: isAnon,
      memberId: isAnon ? null : row.memberId ?? null,
      studentName: isAnon ? 'Anonymous' : row.studentName ?? null,
      smartId: isAnon ? null : row.smartId ?? null,
      studentPhone: isAnon ? null : maskComplaintPhoneForList(row.studentPhone),
      isEscalatedToHq: Boolean(row.isEscalatedToHq),
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}

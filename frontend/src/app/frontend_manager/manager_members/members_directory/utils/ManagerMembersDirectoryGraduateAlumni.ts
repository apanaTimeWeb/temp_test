import type { ManagerGraduateAlumniDetails } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryGraduateAlumniModal';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import {
  formatDirectoryInrRupees,
} from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDepositSettlement';
import { toast } from '@/lib/toast';

export function graduateMemberToAlumni(
  targetMember: ManagerMembersDirectoryRecord,
  details: ManagerGraduateAlumniDetails,
  onUpdateMember?: (updated: ManagerMembersDirectoryRecord) => void
): ManagerMembersDirectoryRecord {
  const depositRemarksSuffix = details.depositSettlementStatus
    ? ` | Deposit: ${details.depositSettlementStatus}${details.depositAmount ? ` (${formatDirectoryInrRupees(details.depositAmount)})` : ''}`
    : '';

  const updatedMember: ManagerMembersDirectoryRecord = {
    ...targetMember,
    seat: details.releaseSeat ? undefined : targetMember.seat,
    locker: details.releaseSeat ? undefined : targetMember.locker,
    remarks: targetMember.remarks
      ? `${targetMember.remarks} | Graduated to Alumni: ${details.exam}${details.designation ? ` (${details.designation})` : ''}${depositRemarksSuffix}`
      : `Graduated to Alumni: ${details.exam}${details.designation ? ` (${details.designation})` : ''} on ${details.leftDate}${depositRemarksSuffix}`,
  };

  onUpdateMember?.(updatedMember);

  const depositToastNotice =
    details.depositSettlementStatus === 'Refunded' && details.depositAmount
      ? ` Deposit ${formatDirectoryInrRupees(details.depositAmount)} refunded.`
      : details.depositSettlementStatus === 'Held'
      ? ` Note: Deposit${details.depositAmount ? ` (${formatDirectoryInrRupees(details.depositAmount)})` : ''} pending clearance.`
      : '';

  toast.success(
    `🎉 ${targetMember.name} graduated to Alumni!${depositToastNotice} ${details.releaseSeat && targetMember.seat ? `Seat ${targetMember.seat} released.` : ''}`,
    { id: `manager-members-graduate-${targetMember.id}` }
  );

  return updatedMember;
}

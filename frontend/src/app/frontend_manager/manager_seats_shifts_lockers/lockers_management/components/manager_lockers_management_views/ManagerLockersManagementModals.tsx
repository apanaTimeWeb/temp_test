'use client';

import { ManagerLockersManagementAddModal } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementAddModal';
import { ManagerLockersManagementAssignModal } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementAssignModal';
import { ManagerLockersManagementLostKeyModal } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementLostKeyModal';
import { ManagerLockersManagementStudentModal } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementStudentModal';
import { ManagerLockersManagementVacateModal } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementVacateModal';
import type { LockerAssignableStudent } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementStudentDropdown';
import type {
  ManagerLockerPolicy,
  ManagerLockersManagementSampleLocker as Locker,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import type { RefObject } from 'react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface ManagerLockersManagementModalsProps {
  dialogRef: RefObject<HTMLDivElement>;
  assignableStudents?: LockerAssignableStudent[];
  policy?: ManagerLockerPolicy | null;
  showAddModal: boolean;
  newLockerId: string;
  addError?: string;
  onLockerIdChange: (val: string) => void;
  onCloseAdd: () => void;
  onSubmitAdd: () => void;
  showAssign: Locker | null;
  onCloseAssign: () => void;
  onAssignLocker: (studentName: string, studentId: string, keyNumber?: string, expiryDate?: string) => void;
  freeTarget: Locker | null;
  keyStatus: 'returned' | 'lost';
  setKeyStatus: (val: 'returned' | 'lost') => void;
  remarks: string;
  setRemarks: (val: string) => void;
  onCloseFree: () => void;
  onConfirmFree: () => void;
  selectedLockerStudent: Locker | null;
  onCloseStudent: () => void;
  onTriggerFreeFromStudent: (locker: Locker) => void;
  onTriggerLostKeyFromStudent: (locker: Locker) => void;
  onMarkAvailableFromStudent?: (locker: Locker) => void;
  lostKeyTarget: Locker | null;
  onCloseLostKey: () => void;
  onConfirmLostKey: (lockerId: string, fineAmount: number, deductFromDeposit: boolean, vacateNow: boolean, remarks?: string) => void;
}

export function ManagerLockersManagementModals({
  dialogRef,
  assignableStudents,
  policy = null,
  showAddModal,
  newLockerId,
  addError,
  onLockerIdChange,
  onCloseAdd,
  onSubmitAdd,
  showAssign,
  onCloseAssign,
  onAssignLocker,
  freeTarget,
  keyStatus,
  setKeyStatus,
  remarks,
  setRemarks,
  onCloseFree,
  onConfirmFree,
  selectedLockerStudent,
  onCloseStudent,
  onTriggerFreeFromStudent,
  onTriggerLostKeyFromStudent,
  onMarkAvailableFromStudent,
  lostKeyTarget,
  onCloseLostKey,
  onConfirmLostKey,
}: ManagerLockersManagementModalsProps) {
  useModalScrollLock(Boolean(showAddModal || showAssign || freeTarget || selectedLockerStudent || lostKeyTarget));
  return (
    <>
      {showAddModal && (
        <ManagerLockersManagementAddModal
          dialogRef={dialogRef}
          newLockerId={newLockerId}
          addError={addError}
          policy={policy}
          onLockerIdChange={onLockerIdChange}
          onClose={onCloseAdd}
          onSubmit={onSubmitAdd}
        />
      )}

      {showAssign && (
        <ManagerLockersManagementAssignModal
          locker={showAssign}
          dialogRef={dialogRef}
          students={assignableStudents}
          policy={policy}
          onClose={onCloseAssign}
          onAssign={onAssignLocker}
        />
      )}

      {freeTarget && (
        <ManagerLockersManagementVacateModal
          freeTarget={freeTarget}
          dialogRef={dialogRef}
          policy={policy}
          keyStatus={keyStatus}
          setKeyStatus={setKeyStatus}
          remarks={remarks}
          setRemarks={setRemarks}
          onClose={onCloseFree}
          onConfirm={onConfirmFree}
        />
      )}

      {selectedLockerStudent && (
        <ManagerLockersManagementStudentModal
          locker={selectedLockerStudent}
          policy={policy}
          dialogRef={dialogRef}
          onClose={onCloseStudent}
          onVacate={onTriggerFreeFromStudent}
          onReportLostKey={onTriggerLostKeyFromStudent}
          onMarkAvailable={onMarkAvailableFromStudent}
        />
      )}

      {lostKeyTarget && (
        <ManagerLockersManagementLostKeyModal
          isOpen={Boolean(lostKeyTarget)}
          locker={lostKeyTarget}
          policy={policy}
          dialogRef={dialogRef}
          onClose={onCloseLostKey}
          onConfirmLostKey={onConfirmLostKey}
        />
      )}
    </>
  );
}

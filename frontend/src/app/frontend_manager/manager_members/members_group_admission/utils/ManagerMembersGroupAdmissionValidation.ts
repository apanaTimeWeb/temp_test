import type { GroupStudentEntry } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal';

export interface GroupManualValidationError {
  id: string;
  message: string;
}

/** Validates manual group admission student rows before submission. */
export function validateGroupManualRows(rows: GroupStudentEntry[]): GroupManualValidationError | null {
  if (rows.length === 0) {
    return { id: 'group-manual-empty', message: 'At least one student application is required.' };
  }

  const seenPhones = new Set<string>();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;
    const rowNum = i + 1;
    const trimmedName = row.name.trim();

    if (!trimmedName || trimmedName.length < 2) {
      return {
        id: 'group-manual-bad-name',
        message: `Student #${rowNum}: Please enter a valid full name (minimum 2 letters).`,
      };
    }

    const phone = row.phone.trim();
    if (!phone || phone.length !== 10 || !/^[6-9]\d{9}$/.test(phone)) {
      return {
        id: 'group-manual-bad-phone',
        message: `Student #${rowNum} (${trimmedName}): Mobile number must be exactly 10 digits starting with 6, 7, 8, or 9.`,
      };
    }

    if (seenPhones.has(phone)) {
      return {
        id: 'group-manual-dup-phone',
        message: `Duplicate mobile number detected: Student #${rowNum} has the same phone number (${phone}) as another student in this batch.`,
      };
    }
    seenPhones.add(phone);

    const guardianPhone = row.guardianPhone.trim();
    if (guardianPhone.length > 0) {
      if (guardianPhone.length !== 10 || !/^[6-9]\d{9}$/.test(guardianPhone)) {
        return {
          id: 'group-manual-bad-guardian-phone',
          message: `Student #${rowNum} (${trimmedName}): Guardian phone must be a valid 10-digit number starting with 6, 7, 8, or 9.`,
        };
      }
      if (guardianPhone === phone) {
        return {
          id: 'group-manual-same-guardian-phone',
          message: `Student #${rowNum} (${trimmedName}): Guardian phone cannot be the same as the student's mobile number.`,
        };
      }
    }
  }

  return null;
}

'use client';
import type { GroupStudentEntry } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal';
import { Trash2 } from 'lucide-react';

interface ManagerMembersGroupAdmissionTableViewProps {
  manualRows: GroupStudentEntry[];
  updateStudent: (index: number, field: keyof GroupStudentEntry, value: string) => void;
  removeStudent: (index: number) => void;
  shiftOptions: string[];
  planOptions: string[];
  seatOptions?: string[];
}

export function ManagerMembersGroupAdmissionTableView({
  manualRows,
  updateStudent,
  removeStudent,
  shiftOptions,
  planOptions,
  seatOptions,
}: ManagerMembersGroupAdmissionTableViewProps) {
  const effectiveSeats = seatOptions ?? [];
  return (
    <div className="border border-border rounded-xl overflow-x-auto w-full">
      <table className="w-full text-xs min-w-[720px]">
        <thead className="bg-surface-highlight border-b border-border text-left font-bold text-text-secondary uppercase sticky top-0 whitespace-nowrap">
          <tr>
            <th className="p-2.5 w-10">#</th>
            <th className="p-2.5 min-w-[160px]">Student Name *</th>
            <th className="p-2.5 min-w-[140px]">Phone (10-digit) *</th>
            <th className="p-2.5 min-w-[100px]">Gender</th>
            <th className="p-2.5 min-w-[160px]">Shift</th>
            <th className="p-2.5 min-w-[150px]">Plan</th>
            <th className="p-2.5 min-w-[120px]">Assigned Seat</th>
            <th className="p-2.5 text-center w-16">Action</th>
          </tr>
        </thead>
        <tbody>
          {manualRows.map((row, index) => {
            const isNameBad = row.name.length > 0 && row.name.trim().length < 2;
            const isPhoneBad =
              row.phone.length > 0 && (!/^[6-9]/.test(row.phone) || row.phone.length < 10);

            return (
              <tr key={row.id} className="border-b border-border last:border-0 hover:bg-surface-hover">
                <td className="p-2.5 font-bold text-text-secondary">{index + 1}</td>
                <td className="p-2">
                  <input id={`grp-table-name-${row.id}`} name={`memberName_${index}`}
                    type="text"
                    maxLength={50}
                    className={`mgr-input py-1.5 text-xs ${isNameBad ? 'border-danger focus:border-danger' : ''}`}
                    placeholder="Full Name"
                    value={row.name}
                    onChange={(e) =>
                      updateStudent(
                        index,
                        'name',
                        e.target.value.replace(/[^\p{L}\p{M}\s.-]/gu, '').slice(0, 50)
                      )
                    }
                    title={isNameBad ? 'Min 2 characters required' : undefined}
                  />
                </td>
                <td className="p-2">
                  <input id={`grp-table-phone-${row.id}`} name={`memberPhone_${index}`}
                    type="tel"
                    inputMode="numeric"
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    className={`mgr-input py-1.5 text-xs font-mono ${isPhoneBad ? 'border-danger focus:border-danger' : ''}`}
                    placeholder="10-digit mobile (6-9)"
                    value={row.phone}
                    onChange={(e) =>
                      updateStudent(
                        index,
                        'phone',
                        e.target.value.replace(/\D/g, '').slice(0, 10)
                      )
                    }
                    title={
                      isPhoneBad
                        ? '10-digit phone number starting with 6-9 required'
                        : undefined
                    }
                  />
                </td>
                <td className="p-2">
                  <select id={`grp-table-gender-${row.id}`} name={`memberGender_${index}`}
                    className="mgr-select py-1.5 text-xs"
                    value={row.gender}
                    onChange={(e) => updateStudent(index, 'gender', e.target.value)}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </td>
                <td className="p-2">
                  <select id={`grp-table-shift-${row.id}`} name={`memberShift_${index}`}
                    className="mgr-select py-1.5 text-xs"
                    value={row.shift}
                    onChange={(e) => updateStudent(index, 'shift', e.target.value)}
                  >
                    {shiftOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-2">
                  <select id={`grp-table-plan-${row.id}`} name={`memberPlan_${index}`}
                    className="mgr-select py-1.5 text-xs opacity-70 cursor-not-allowed"
                    value={row.plan}
                    disabled
                    aria-disabled="true"
                    title="Plan is controlled by the batch plan selector above"
                    onChange={(e) => updateStudent(index, 'plan', e.target.value)}
                  >
                    {planOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-2">
                  <select id={`grp-table-seat-${row.id}`} name={`memberSeat_${index}`}
                    className="mgr-select py-1.5 text-xs font-mono font-medium"
                    value={row.seatPreference || 'Any Seat'}
                    onChange={(e) => updateStudent(index, 'seatPreference', e.target.value)}
                  >
                    <option value="Any Seat">Any Seat</option>
                    {effectiveSeats.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-2 text-center">
                  <button
                    type="button"
                    onClick={() => removeStudent(index)}
                    disabled={manualRows.length <= 1}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center text-danger-text hover:text-danger disabled:opacity-30 p-1.5 rounded"
                    title="Remove Student"
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}


'use client';
// RESPONSIBILITY: Member directory picker, name, and phone fields for the add complaint modal.

import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';

interface ManagerCommunicationComplaintsAddMemberFieldsProps {
  studentOptions: ComboboxOption[];
  selectedStudentId: string;
  onSelectStudent: (studentId: string) => void;
  studentName: string;
  onStudentNameChange: (value: string) => void;
  studentPhone: string;
  onStudentPhoneChange: (value: string) => void;
  anonymous: boolean;
  onAnonymousChange: (checked: boolean) => void;
  studentError: boolean;
  studentRef: RefObject<HTMLInputElement>;
}

export function ManagerCommunicationComplaintsAddMemberFields({
  studentOptions,
  selectedStudentId,
  onSelectStudent,
  studentName,
  onStudentNameChange,
  studentPhone,
  onStudentPhoneChange,
  anonymous,
  onAnonymousChange,
  studentError,
  studentRef,
}: ManagerCommunicationComplaintsAddMemberFieldsProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');

  return (
    <>
      <label
        htmlFor="complaint-anonymous"
        className="flex items-start gap-2.5 rounded-xl border border-border bg-surface px-3 py-2.5 cursor-pointer select-none min-h-11"
      >
        <input
          id="complaint-anonymous"
          name="anonymous"
          type="checkbox"
          checked={anonymous}
          onChange={(e) => onAnonymousChange(e.target.checked)}
          className="mt-0.5 rounded border-border"
        />
        <span className="min-w-0">
          <span className="block font-semibold text-text-primary">{tUi('field_anonymous_label')}</span>
          <span className="block text-xs text-text-secondary">{tUi('field_anonymous_hint')}</span>
        </span>
      </label>

      {!anonymous && (
        <>
          <div className="space-y-1">
            <span className="font-semibold text-text-primary block">{tUi('field_select_member')}</span>
            <SearchableCombobox
              options={studentOptions}
              value={selectedStudentId}
              onChange={onSelectStudent}
              placeholder={tUi('field_select_member_placeholder')}
              searchPlaceholder={tUi('field_select_member_search')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="complaint-student-name" className="font-semibold text-text-primary block mb-1">
                {tUi('field_student_name')}
              </label>
              <input
                ref={studentRef}
                id="complaint-student-name"
                name="studentName"
                maxLength={120}
                type="text"
                required
                aria-invalid={studentError}
                aria-describedby={studentError ? 'complaint-student-name-error' : undefined}
                className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs text-text-primary outline-none focus:border-border-focus"
                placeholder={tUi('field_student_name_placeholder')}
                value={studentName}
                onChange={(e) => onStudentNameChange(e.target.value)}
              />
              {studentError && (
                <p id="complaint-student-name-error" role="alert" className="text-danger-text text-xs mt-1">
                  {tUi('val_student_required')}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="complaint-phone" className="font-semibold text-text-primary block mb-1">
                {tUi('field_phone_label')}
              </label>
              <input
                id="complaint-phone"
                name="studentPhone"
                maxLength={32}
                type="tel"
                inputMode="tel"
                className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs font-mono text-text-primary outline-none focus:border-border-focus"
                placeholder={tUi('field_phone_placeholder')}
                value={studentPhone}
                onChange={(e) => onStudentPhoneChange(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
              />
            </div>
          </div>
        </>
      )}
    </>
  );
}

'use client';

import { ManagerMembersAlumniAddFormFields } from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_dialogs/ManagerMembersAlumniAddFormFields';
import { ManagerMembersAlumniDepositClearanceBox } from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_dialogs/ManagerMembersAlumniDepositClearanceBox';
import { useManagerMembersAlumniActiveMembers } from '@/app/frontend_manager/manager_members/members_alumni/hooks/useManagerMembersAlumniActiveMembers';
import type { AlumniStudentOption, MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import type { ManagerMembersAlumniTenantScope } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniTypes';
import { maskAlumniPhoneForDisplay } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniCsv';
import { formatAlumniInr } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniDepositSettlement';
import { formatAlumniIstIsoDate } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniFormatting';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { focusFirstInvalidFieldInForm } from '@/lib/formValidationFocus';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Check, CheckCircle2, GraduationCap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export interface ManagerMembersAlumniAddModalProps {
  isOpen: boolean;
  tenantScope?: ManagerMembersAlumniTenantScope;
  onClose: () => void;
  onAdd: (alumni: MembersAlumniRow) => Promise<{ ok: boolean; error?: string }> | void;
}

export function ManagerMembersAlumniAddModal({ isOpen, tenantScope, onClose, onAdd }: ManagerMembersAlumniAddModalProps) {
  const tManagerUi = useTranslations('manager.manager_alumni.ui');
  useModalScrollLock(isOpen);
  const titleId = useId();
  const studentSelectId = useId();
  const studentErrorId = useId();
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [exam, setExam] = useState('');
  const [duration, setDuration] = useState('12 Months');
  const [leftDate, setLeftDate] = useState(() => formatAlumniIstIsoDate());
  const [currentStatus, setCurrentStatus] = useState<MembersAlumniRow['currentStatus']>('Cleared Exam');
  const [designation, setDesignation] = useState('');
  const [testimonial, setTestimonial] = useState('');
  const [depositSettlementStatus, setDepositSettlementStatus] = useState<MembersAlumniRow['depositSettlementStatus']>('Refunded');
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [depositAmountMinor, setDepositAmountMinor] = useState<number | undefined>(undefined);
  const [hasHeldDeposit, setHasHeldDeposit] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<{ field: 'student' | 'name' | 'phone' | 'exam'; message: string } | null>(null);

  const handleResetForm = () => {
    setSelectedStudentId(''); setName(''); setPhone(''); setExam(''); setDuration('12 Months');
    setLeftDate(formatAlumniIstIsoDate()); setCurrentStatus('Cleared Exam');
    setDesignation(''); setTestimonial(''); setHasHeldDeposit(false); setDepositAmount(0); setDepositAmountMinor(undefined); setDepositSettlementStatus('Refunded');
    setValidationError(null);
  };

  useEffect(() => {
    if (!isOpen) return;
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !isSubmitting) { handleResetForm(); onClose(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocusRef.current?.focus();
    };
  }, [isOpen, isSubmitting, onClose]);

  const [memberSearch, setMemberSearch] = useState('');
  const [debouncedMemberSearch, setDebouncedMemberSearch] = useState('');
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedMemberSearch(memberSearch.trim()), 300);
    return () => window.clearTimeout(t);
  }, [memberSearch]);
  const availableStudents: AlumniStudentOption[] = useManagerMembersAlumniActiveMembers(isOpen, tenantScope, {
    search: debouncedMemberSearch || undefined,
    page: 1,
    limit: 25,
  });

  const studentOptions: ComboboxOption[] = useMemo(
    () => availableStudents.map((s) => ({ value: s.id, label: `${s.name} (${s.id})`, subLabel: `${maskAlumniPhoneForDisplay(s.phone)}${s.department || s.preparationFor ? ` · ${s.department || s.preparationFor}` : ''}`, badge: s.status })),
    [availableStudents],
  );

  const selectedStudent = useMemo(() => availableStudents.find((s) => s.id === selectedStudentId), [availableStudents, selectedStudentId]);

  const handleSelectStudent = (studentId: string) => {
    setValidationError(null);
    setSelectedStudentId(studentId);
    if (!studentId) { handleResetForm(); return; }
    const found = availableStudents.find((s) => s.id === studentId);
    if (!found) return;
    setName(found.name);
    setPhone(found.phone.replace(/\D/g, '').slice(0, 15));
    if (found.department || found.preparationFor) setExam(found.department || found.preparationFor || '');
    const heldMinor = typeof found.securityDepositMinor === 'number' && found.securityDepositMinor > 0 ? found.securityDepositMinor : undefined;
    const heldAmt = heldMinor !== undefined ? heldMinor / 100 : (typeof found.securityDeposit === 'number' && found.securityDeposit > 0 ? found.securityDeposit : 0);
    const pendingDuesMinor = (found.dueFeeMinor ?? 0) + (found.unpaidFineMinor ?? 0);
    if (heldAmt > 0) {
      setHasHeldDeposit(true);
      setDepositAmount(heldAmt);
      setDepositAmountMinor(heldMinor);
      // OPS-02: Never default to Refunded when member has unpaid fees or fines.
      setDepositSettlementStatus(pendingDuesMinor > 0 ? 'Held' : 'Refunded');
    } else {
      setHasHeldDeposit(false);
      setDepositAmount(0);
      setDepositAmountMinor(undefined);
      setDepositSettlementStatus('No Deposit');
    }
  };

  const handleClearSelectedStudent = () => {
    setSelectedStudentId(''); setName(''); setPhone(''); setExam('');
    setHasHeldDeposit(false); setDepositAmount(0); setDepositAmountMinor(undefined); setDepositSettlementStatus('Refunded');
  };

  const handleClose = () => { handleResetForm(); onClose(); };
  if (!isOpen) return null;

  const failField = (formEl: HTMLFormElement, field: 'student' | 'name' | 'phone' | 'exam', message: string, toastId: string) => {
    setValidationError({ field, message });
    toast.error(message, { id: toastId });
    window.setTimeout(() => focusFirstInvalidFieldInForm(formEl), 20);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    if (!selectedStudent?.memberUuid) {
      return failField(formEl, 'student', tManagerUi('val_select_member'), 'alumni-add-no-member');
    }
    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      return failField(formEl, 'name', tManagerUi('val_name_min'), 'alumni-add-bad-name');
    }
    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length < 7 || cleanPhone.length > 15) {
      return failField(formEl, 'phone', tManagerUi('val_phone_len'), 'alumni-add-bad-phone-len');
    }
    const trimmedExam = exam.trim();
    if (!trimmedExam || trimmedExam.length < 2) {
      return failField(formEl, 'exam', tManagerUi('val_exam_required'), 'alumni-add-bad-exam');
    }
    setValidationError(null);

    const newRecord: MembersAlumniRow = {
      id: `ALM-${Date.now().toString().slice(-4)}`,
      memberId: selectedStudent.memberUuid,
      name: trimmedName, phone: cleanPhone, leftDate, duration: duration.trim() || '1 Year',
      exam: trimmedExam, designation: designation.trim(), testimonial: testimonial.trim(), currentStatus,
      depositSettlementStatus: hasHeldDeposit ? depositSettlementStatus : 'No Deposit',
      depositAmount: hasHeldDeposit ? depositAmount : undefined,
      depositAmountMinor: hasHeldDeposit ? depositAmountMinor : undefined,
    };

    setIsSubmitting(true);
    try {
      const result = await onAdd(newRecord);
      if (result && !result.ok) return;
      handleResetForm();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="w-full max-w-xl rounded-2xl border border-border bg-overlay p-4 sm:p-6 shadow-dialog space-y-4 sm:space-y-5 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text flex items-center justify-center shrink-0">
              <GraduationCap size={22} className="text-primary-text" aria-hidden="true" />
            </div>
            <div>
              <h2 id={titleId} className="text-base sm:text-lg font-bold text-text-primary">{tManagerUi('add_alumni_modal_title')}</h2>
              <p className="text-xs text-text-secondary">{tManagerUi('add_alumni_modal_subtitle')}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
          <div className="space-y-1.5 p-3 sm:p-3.5 rounded-xl bg-surface border border-border">
            <label htmlFor={studentSelectId} className="font-semibold text-text-primary block">{tManagerUi('select_enrolled_member_label')}</label>
            <SearchableCombobox
              id={studentSelectId}
              options={studentOptions}
              value={selectedStudentId}
              onChange={handleSelectStudent}
              aria-label={tManagerUi('select_enrolled_member_label')}
              aria-invalid={validationError?.field === 'student'}
              aria-describedby={validationError?.field === 'student' ? studentErrorId : undefined}
              placeholder={tManagerUi('select_member_placeholder')}
              searchPlaceholder={tManagerUi('search_member_placeholder')}
              search={memberSearch}
              onSearchChange={setMemberSearch}
            />
            {validationError?.field === 'student' && (
              <p id={studentErrorId} role="alert" className="text-danger-text text-xs mt-1">
                {validationError.message}
              </p>
            )}
            {selectedStudent && (
              <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-success-bg text-success-text border border-success font-medium">
                <span className="flex items-center gap-1.5 text-xs truncate">
                  <Check size={14} className="text-success-text shrink-0" aria-hidden="true" />
                  <span>{selectedStudent.name} ({selectedStudent.id})</span>
                  <span className="text-text-secondary text-xs hidden sm:inline">
                    {selectedStudent.seat ? `· ${selectedStudent.seat} ` : ''}· {maskAlumniPhoneForDisplay(selectedStudent.phone)}
                  </span>
                </span>
                <button type="button" onClick={handleClearSelectedStudent} className="min-h-11 px-2 text-xs text-danger-text font-bold hover:underline shrink-0 self-end sm:self-auto cursor-pointer">
                  {tManagerUi('clear_change_label')}
                </button>
              </div>
            )}
            {selectedStudent && ((selectedStudent.dueFeeMinor ?? 0) + (selectedStudent.unpaidFineMinor ?? 0) > 0) && !hasHeldDeposit && (
              <p role="alert" className="mt-2 rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
                {tManagerUi('pending_dues_warning', { amount: formatAlumniInr(((selectedStudent.dueFeeMinor ?? 0) + (selectedStudent.unpaidFineMinor ?? 0)) / 100) })}
              </p>
            )}
            {hasHeldDeposit && (
              <ManagerMembersAlumniDepositClearanceBox
                memberId={selectedStudent?.memberUuid}
                depositAmount={depositAmount}
                pendingDuesAmount={((selectedStudent?.dueFeeMinor ?? 0) + (selectedStudent?.unpaidFineMinor ?? 0)) / 100}
                depositSettlementStatus={depositSettlementStatus}
                onChangeSettlement={setDepositSettlementStatus}
              />
            )}
          </div>

          <ManagerMembersAlumniAddFormFields
            name={name} setName={setName} phone={phone} setPhone={setPhone} exam={exam} setExam={setExam}
            designation={designation} setDesignation={setDesignation} currentStatus={currentStatus} setCurrentStatus={setCurrentStatus}
            duration={duration} setDuration={setDuration} leftDate={leftDate} setLeftDate={setLeftDate} maxLeftDate={formatAlumniIstIsoDate()} testimonial={testimonial} setTestimonial={setTestimonial}
            validationError={validationError}
            onClearValidationError={(field) => {
              if (validationError?.field === field) setValidationError(null);
            }}
          />

          <div className="flex flex-col-reverse sm:flex-row justify-end items-center gap-2 sm:gap-3 pt-4 border-t border-border">
            <button type="button" onClick={handleClose} className="inline-flex min-h-11 items-center justify-center text-xs px-4 w-full sm:w-auto font-semibold rounded-xl bg-danger-bg text-danger-text border border-danger hover:opacity-90 motion-safe:transition-colors cursor-pointer">
              {tManagerUi('cancel_label')}
            </button>
            <button type="submit" disabled={isSubmitting} className="mgr-btn-primary inline-flex min-h-11 items-center justify-center gap-2 text-xs px-5 w-full sm:w-auto font-semibold motion-safe:transition-colors cursor-pointer disabled:opacity-50">
              <CheckCircle2 size={16} className="text-on-primary shrink-0" aria-hidden="true" />
              <span>{isSubmitting ? tManagerUi('saving_label') : tManagerUi('save_alumni_label')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ManagerMembersAlumniAddModal;

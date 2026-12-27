'use client';
// RESPONSIBILITY: Accessible modal form to lodge a new member complaint with validation focus, DTO limits, and i18n.

import { ManagerCommunicationComplaintsAddMemberFields } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsAddMemberFields';
import { ManagerCommunicationComplaintsLocationPriorityFields } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsLocationPriorityFields';
import {
  MANAGER_COMMUNICATION_COMPLAINTS_LIMITS,
  MANAGER_COMPLAINT_CATEGORIES,
  MANAGER_COMPLAINT_UUID_REGEX,
} from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import { useManagerComplaintsDialogFocus } from '@/app/frontend_manager/manager_communication/communication_complaints/hooks/ManagerCommunicationComplaintsDialogFocus';
import { useManagerComplaintMembersOptions } from '@/app/frontend_manager/manager_communication/communication_complaints/hooks/useManagerCommunicationComplaintsComplaints';
import type { CreateManagerComplaintPayload } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { scrollAndFocusElement } from '@/lib/formValidationFocus';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Loader2, MessageSquarePlus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export interface ManagerCommunicationComplaintsAddModalProps {
  isOpen: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateManagerComplaintPayload) => Promise<boolean>;
}

export default function ManagerCommunicationComplaintsAddModal({
  isOpen,
  isSubmitting = false,
  onClose,
  onSubmit,
}: ManagerCommunicationComplaintsAddModalProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');
  const tErrors = useTranslations('manager.manager_complaints.errors');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const studentRef = useRef<HTMLInputElement | null>(null);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const descRef = useRef<HTMLTextAreaElement | null>(null);

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [seatNumber, setSeatNumber] = useState('');
  const [seatTag, setSeatTag] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [category, setCategory] = useState<string>(MANAGER_COMPLAINT_CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [validationField, setValidationField] = useState<'student' | 'title' | 'description' | null>(null);
  const membersQuery = useManagerComplaintMembersOptions(isOpen);
  const membersSource = membersQuery.options;
  useModalScrollLock(isOpen);
  useManagerComplaintsDialogFocus(dialogRef, onClose, isOpen);

  const studentOptions: ComboboxOption[] = useMemo(
    () => membersSource.map((s) => ({ value: s.id, label: s.name ? `${s.name} (${s.id})` : s.id, subLabel: [s.seat, s.shift].filter(Boolean).join(' · ') || undefined, badge: s.status || undefined })),
    [membersSource],
  );
  const quickLocationTags = useMemo(() => {
    const sel = membersSource.find((s) => s.id === selectedStudentId);
    return Array.from(new Set([...(sel?.seat ? [sel.seat.trim()] : []), ...membersSource.map((s) => (s.seat ?? '').trim())].filter(Boolean))).slice(0, 6);
  }, [membersSource, selectedStudentId]);

  const handleSelectStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    const found = membersSource.find((s) => s.id === studentId);
    if (!found) return;
    setStudentName(found.name ? `${found.name} (${found.id})` : found.id);
    setSeatNumber(found.seat ?? '');
    setSeatTag(found.seat ?? '');
    setStudentPhone(found.phone && !found.phone.includes('•') ? found.phone : '');
    if (validationField === 'student') setValidationField(null);
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!anonymous && !studentName.trim()) {
      setValidationField('student');
      toast.error(tUi('val_student_required'), { id: 'manager-complaints-add-validation-error' });
      if (studentRef.current) scrollAndFocusElement(studentRef.current);
      return;
    }
    if (!title.trim()) {
      setValidationField('title');
      toast.error(tUi('val_title_required'), { id: 'manager-complaints-add-validation-error' });
      if (titleRef.current) scrollAndFocusElement(titleRef.current);
      return;
    }
    if (!description.trim()) {
      setValidationField('description');
      toast.error(tUi('val_description_required'), { id: 'manager-complaints-add-validation-error' });
      if (descRef.current) scrollAndFocusElement(descRef.current);
      return;
    }
    setValidationField(null);

    const foundMember = membersSource.find((s) => s.id === selectedStudentId);
    const validMemberUuid =
      foundMember?.memberUuid && MANAGER_COMPLAINT_UUID_REGEX.test(foundMember.memberUuid)
        ? foundMember.memberUuid
        : undefined;
    const assignedTag = (seatTag.trim() || seatNumber.trim()).slice(
      0,
      MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.SEAT_MAX,
    );

    const ok = await onSubmit({
      memberId: anonymous ? undefined : validMemberUuid,
      studentName: anonymous ? undefined : studentName.trim().slice(0, 120),
      anonymous,
      subject: title.trim().slice(0, MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.SUBJECT_MAX),
      description: description.trim().slice(0, MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.DESCRIPTION_MAX),
      category: category.slice(0, MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.CATEGORY_MAX),
      priority: priority.toUpperCase(),
      seatNumber: anonymous ? undefined : (assignedTag || undefined),
      studentPhone: anonymous ? undefined : (studentPhone.trim().slice(0, MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.PHONE_MAX) || undefined),
    });

    if (!ok) return;

    toast.success(tUi('toast_complaint_added', { name: anonymous ? tUi('anonymous') : studentName.trim() }), { id: 'manager-complaints-add-success' });
    setSelectedStudentId(''); setStudentName(''); setAnonymous(false); setSeatNumber(''); setSeatTag(''); setStudentPhone('');
    setTitle(''); setDescription(''); setPriority('Normal');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-complaint-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-dialog space-y-4 max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-danger-bg text-danger-text flex items-center justify-center shrink-0">
              <MessageSquarePlus size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="add-complaint-modal-title" className="text-base font-bold text-text-primary truncate">
                {tUi('add_modal_title')}
              </h2>
              <p className="text-xs text-text-secondary truncate">{tUi('add_modal_subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer shrink-0"
            aria-label={tUi('close')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto space-y-3.5 pr-1 text-xs">
          <ManagerCommunicationComplaintsAddMemberFields
            studentOptions={studentOptions}
            selectedStudentId={selectedStudentId}
            onSelectStudent={handleSelectStudent}
            studentName={studentName}
            onStudentNameChange={(val) => {
              setStudentName(val);
              if (validationField === 'student') setValidationField(null);
            }}
            studentPhone={studentPhone}
            onStudentPhoneChange={setStudentPhone}
            anonymous={anonymous}
            onAnonymousChange={(checked) => {
              setAnonymous(checked);
              if (checked && validationField === 'student') setValidationField(null);
            }}
            studentError={validationField === 'student'}
            studentRef={studentRef}
          />
          {membersQuery.isError && (
            <div role="alert" className="flex items-center justify-between gap-2 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
              <span>{tUi('members_load_error')}</span>
              <button type="button" onClick={() => void membersQuery.refetch()} className="min-h-11 rounded border border-danger bg-card px-3 font-semibold hover:bg-surface-hover cursor-pointer">
                {tErrors('RETRY')}
              </button>
            </div>
          )}

          <ManagerCommunicationComplaintsLocationPriorityFields
            seatTag={seatTag}
            onSeatTagChange={setSeatTag}
            quickLocationTags={quickLocationTags}
            priority={priority}
            onPriorityChange={setPriority}
          />

          <div className="space-y-1">
            <label htmlFor="complaint-category" className="font-semibold text-text-primary block">
              {tUi('field_category_label')}
            </label>
            <select
              id="complaint-category"
              name="category"
              className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs text-text-primary outline-none focus:border-border-focus"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {MANAGER_COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="complaint-title" className="font-semibold text-text-primary block mb-1">
              {tUi('field_title_label')}
            </label>
            <input
              ref={titleRef}
              id="complaint-title"
              name="subject"
              maxLength={MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.SUBJECT_MAX}
              type="text"
              required
              aria-invalid={validationField === 'title'}
              aria-describedby={validationField === 'title' ? 'complaint-title-error' : undefined}
              className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs text-text-primary outline-none focus:border-border-focus"
              placeholder={tUi('field_title_placeholder')}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (validationField === 'title') setValidationField(null);
              }}
            />
            {validationField === 'title' && (
              <p id="complaint-title-error" role="alert" className="text-danger-text text-xs mt-1">
                {tUi('val_title_required')}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="complaint-description" className="font-semibold text-text-primary block mb-1">
              {tUi('field_description_label')}
            </label>
            <textarea
              ref={descRef}
              id="complaint-description"
              name="description"
              maxLength={MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.DESCRIPTION_MAX}
              required
              rows={3}
              aria-invalid={validationField === 'description'}
              aria-describedby={validationField === 'description' ? 'complaint-description-error' : undefined}
              className="w-full rounded-lg border border-border bg-surface p-3 text-xs text-text-primary outline-none focus:border-border-focus resize-none"
              placeholder={tUi('field_description_placeholder')}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (validationField === 'description') setValidationField(null);
              }}
            />
            {validationField === 'description' && (
              <p id="complaint-description-error" role="alert" className="text-danger-text text-xs mt-1">
                {tUi('val_description_required')}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 rounded-xl border border-border text-text-secondary hover:text-text-primary cursor-pointer"
            >
              {tUi('cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-xl text-sm font-semibold text-on-primary bg-primary border border-transparent cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{tUi('submit_complaint')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

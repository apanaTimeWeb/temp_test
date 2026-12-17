'use client';

import { ButtonLoader } from '@/app/frontend_manager/components/ManagerLoader';
import type { CreateManagerComplaintPayload } from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api';
import { useManagerComplaintMembersOptions } from '@/app/frontend_manager/manager_communication/communication_complaints/hooks/useManagerCommunicationComplaintsComplaints';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { MessageSquarePlus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { ManagerCommunicationComplaintsLocationPriorityFields } from '@/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsLocationPriorityFields';
import { MANAGER_COMPLAINT_CATEGORIES as CATEGORIES } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [seatNumber, setSeatNumber] = useState('');
  const membersSource = useManagerComplaintMembersOptions(isOpen);
  const [seatTag, setSeatTag] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [validationError, setValidationError] = useState<{ field: 'student' | 'title' | 'description'; message: string } | null>(null);

  const studentOptions: ComboboxOption[] = useMemo(
    () =>
      membersSource.map((s) => ({
        value: s.id,
        label: `${s.name} (${s.id})`,
        subLabel: `Seat: ${s.seat || 'General'} · Shift: ${s.shift || 'Morning'}`,
        badge: s.status,
      })),
    [membersSource]
  );

  const handleSelectStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    const found = membersSource.find((s) => s.id === studentId);
    if (found) {
      setStudentName(`${found.name} (${found.id})`);
      setSeatNumber(found.seat || '');
      setSeatTag(found.seat ? `Seat ${found.seat}` : 'General Study Area');
      if (found.phone) setStudentPhone(found.phone);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) {
      const msg = 'Please select or enter a Student.';
      setValidationError({ field: 'student', message: msg });
      toast.error(msg, { id: 'manager-complaints-add-validation-error' });
      return;
    }
    if (!title.trim()) {
      const msg = 'Please enter an Issue Title / Summary.';
      setValidationError({ field: 'title', message: msg });
      toast.error(msg, { id: 'manager-complaints-add-validation-error' });
      return;
    }
    if (!description.trim()) {
      const msg = 'Please provide a Detailed Description.';
      setValidationError({ field: 'description', message: msg });
      toast.error(msg, { id: 'manager-complaints-add-validation-error' });
      return;
    }
    setValidationError(null);

    const foundMember = membersSource.find((s) => s.id === selectedStudentId);
    const validMemberUuid =
      foundMember?.memberUuid && UUID_RE.test(foundMember.memberUuid)
        ? foundMember.memberUuid
        : undefined;

    const assignedTag =
      seatTag.trim() || (seatNumber.trim() ? `Seat ${seatNumber.trim()}` : 'General Study Area');

    const ok = await onSubmit({
      memberId: validMemberUuid,
      subject: `${category}: ${title.trim()}${priority === 'Urgent' ? ' [URGENT]' : ''}`.slice(0, 200),
      description: validMemberUuid
        ? description.trim()
        : `Student: ${studentName.trim()}\n${description.trim()}`,
      category,
      priority: priority.toUpperCase(),
      seatNumber: assignedTag.slice(0, 32),
      studentPhone: studentPhone.trim() || undefined,
    });

    if (!ok) return;

    toast.success(`Complaint registered for ${studentName} at ${assignedTag}`, {
      id: 'manager-complaints-add-success',
    });
    setSelectedStudentId('');
    setStudentName('');
    setSeatNumber('');
    setSeatTag('');
    setStudentPhone('');
    setTitle('');
    setDescription('');
    setPriority('Normal');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-dialog space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-danger-bg text-danger flex items-center justify-center">
              <MessageSquarePlus size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-primary">Lodge Student Complaint</h2>
              <p className="text-xs text-text-secondary">Record a maintenance, facility, or student concern ticket</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary motion-safe:transition-colors p-1"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto space-y-3.5 pr-1 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-text-primary block">Select Student from Directory *</label>
            <SearchableCombobox
              options={studentOptions}
              value={selectedStudentId}
              onChange={handleSelectStudent}
              placeholder="Search student by name or Smart ID (e.g. Rahul, LIB-001)..."
              searchPlaceholder="Type name or ID..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="complaint-student-name" className="font-semibold text-text-primary block mb-1">Student Identifier *</label>
              <input
                id="complaint-student-name"
                maxLength={100}
                type="text"
                required
                aria-invalid={validationError?.field === 'student'}
                aria-describedby={validationError?.field === 'student' ? 'complaint-student-name-error' : undefined}
                className="mgr-input text-xs"
                placeholder="Student name"
                value={studentName}
                onChange={(e) => {
                  setStudentName(e.target.value);
                  if (validationError?.field === 'student') setValidationError(null);
                }}
              />
              {validationError?.field === 'student' && (
                <p id="complaint-student-name-error" role="alert" className="text-danger text-xs mt-1">
                  {validationError.message}
                </p>
              )}
            </div>
            <div>
              <label className="font-semibold text-text-primary block mb-1">Student WhatsApp Phone</label>
              <input
                maxLength={15}
                type="tel"
                inputMode="tel"
                pattern="^[0-9+\-\s()]{7,15}$"
                className="mgr-input text-xs font-mono"
                placeholder="e.g. 9876543210"
                value={studentPhone}
                onChange={(e) => setStudentPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
              />
            </div>
          </div>

          <ManagerCommunicationComplaintsLocationPriorityFields
            seatTag={seatTag}
            onSeatTagChange={setSeatTag}
            priority={priority}
            onPriorityChange={setPriority}
          />

          <div className="space-y-1">
            <label className="font-semibold text-text-primary block">Issue Category *</label>
            <select className="mgr-select text-xs w-full" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="complaint-title" className="font-semibold text-text-primary block mb-1">Issue Title / Summary *</label>
            <input
              id="complaint-title"
              maxLength={100}
              type="text"
              required
              aria-invalid={validationError?.field === 'title'}
              aria-describedby={validationError?.field === 'title' ? 'complaint-title-error' : undefined}
              className="mgr-input text-xs"
              placeholder="e.g. Water leaking from AC unit onto desk"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (validationError?.field === 'title') setValidationError(null);
              }}
            />
            {validationError?.field === 'title' && (
              <p id="complaint-title-error" role="alert" className="text-danger text-xs mt-1">
                {validationError.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="complaint-description" className="font-semibold text-text-primary block mb-1">Detailed Description *</label>
            <textarea
              id="complaint-description"
              maxLength={1000}
              required
              rows={3}
              aria-invalid={validationError?.field === 'description'}
              aria-describedby={validationError?.field === 'description' ? 'complaint-description-error' : undefined}
              className="mgr-input text-xs resize-none"
              placeholder="Describe the complaint in detail..."
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (validationError?.field === 'description') setValidationError(null);
              }}
            />
            {validationError?.field === 'description' && (
              <p id="complaint-description-error" role="alert" className="text-danger text-xs mt-1">
                {validationError.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-border text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="mc-btn-primary flex items-center gap-2 cursor-pointer">
              {isSubmitting ? <ButtonLoader icon="message-square-warning" /> : null}
              <span>Submit Complaint</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

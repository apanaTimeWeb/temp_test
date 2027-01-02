'use client';
// RESPONSIBILITY: Modal dialog using RHF v7 + Zod allowing manager to edit member attributes with unsaved-changes guard.

import { ManagerMembersDirectoryEditFormTabs, type EditTab } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryEditFormTabs';
import type {
  ManagerMembersDirectoryRecord,
  ManagerMembersDirectoryTenantScope,
} from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { zodResolver } from '@hookform/resolvers/zod';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertTriangle, Armchair, Check, CreditCard, GraduationCap, Loader2, User, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

export const memberEditSchema = z.object({
  name: z.string().trim().min(1, 'Student Full Name is required.'),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => !/[a-zA-Z]/.test(v) && v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15,
      'Phone number must be at least 7 digits (7 to 15 digits, no letters).',
    ),
  email: z.string().trim().email('Invalid email address.').optional().or(z.literal('')),
  expiryDate: z.string().trim().min(1, 'Plan Expiry Date is required.'),
});

type MemberEditCoreValues = z.infer<typeof memberEditSchema>;

export interface ManagerMembersDirectoryEditModalProps {
  member: ManagerMembersDirectoryRecord;
  isOpen: boolean;
  tenantScope?: ManagerMembersDirectoryTenantScope;
  onClose: () => void;
  onSave: (updated: ManagerMembersDirectoryRecord) => void | Promise<void>;
}

export function ManagerMembersDirectoryEditModal({ member, isOpen, tenantScope, onClose, onSave }: ManagerMembersDirectoryEditModalProps) {
  useModalScrollLock(isOpen);
  const tManagerUi = useTranslations('manager.manager_member_directory.ui');
  const [formData, setFormData] = useState<ManagerMembersDirectoryRecord>({ ...member });
  const [activeTab, setActiveTab] = useState<EditTab>('personal');
  const [showConfirmDiscard, setShowConfirmDiscard] = useState(false);

  const {
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { isDirty, isSubmitting, errors },
  } = useForm<MemberEditCoreValues>({
    resolver: zodResolver(memberEditSchema),
    defaultValues: {
      name: member.name,
      phone: member.phone,
      email: member.email ?? '',
      expiryDate: member.expiryDate,
    },
  });

  useEffect(() => {
    setFormData({ ...member });
    reset({
      name: member.name,
      phone: member.phone,
      email: member.email ?? '',
      expiryDate: member.expiryDate,
    });
    clearErrors();
    setShowConfirmDiscard(false);
  }, [member, isOpen, reset, clearErrors]);

  // Warn browser unload if modal is open with unsaved edits.
  useEffect(() => {
    if (!isOpen || !isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isOpen, isDirty]);

  if (!isOpen) return null;

  const handleChange = (field: keyof ManagerMembersDirectoryRecord, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === 'name' || field === 'phone' || field === 'email' || field === 'expiryDate') {
      setValue(field, value, { shouldDirty: true, shouldValidate: false });
      clearErrors(field);
    }
    clearErrors('root');
  };

  const handleAttemptClose = () => {
    if (isDirty) {
      setShowConfirmDiscard(true);
    } else {
      onClose();
    }
  };

  const handleConfirmDiscard = () => {
    setShowConfirmDiscard(false);
    onClose();
  };

  const firstError =
    errors.root?.message ??
    errors.name?.message ??
    errors.phone?.message ??
    errors.email?.message ??
    errors.expiryDate?.message ??
    null;

  const onValidSubmit = async () => {
    const joinIso = (member.joinDate ?? '').trim().slice(0, 10);
    const expiryIso = (formData.expiryDate ?? '').trim().slice(0, 10);
    if (joinIso && expiryIso && expiryIso < joinIso) {
      setError('expiryDate', { message: `Plan Expiry Date cannot be earlier than Join Date (${joinIso}).` });
      setActiveTab('plan_status');
      return;
    }
    try {
      await onSave(formData);
    } catch {
      setError('root', { message: 'Unable to save member profile. Please try again.' });
    }
  };

  const onInvalidSubmit = (fieldErrors: {
    name?: unknown;
    phone?: unknown;
    email?: unknown;
    expiryDate?: unknown;
  }) => {
    if (fieldErrors.name || fieldErrors.phone || fieldErrors.email) setActiveTab('personal');
    else if (fieldErrors.expiryDate) setActiveTab('plan_status');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-edit-member-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4 overflow-y-auto"
      onKeyDown={(e) => { if (e.key === 'Escape') handleAttemptClose(); }}
    >
      <div className="bg-overlay border border-border rounded-2xl shadow-floating max-w-2xl w-full max-h-screen flex flex-col overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between bg-surface-highlight">
          <div>
            <h3 id="manager-edit-member-modal-title" className="text-lg font-bold text-text-primary">
              {tManagerUi('edit_member_profile')}
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              <span className="font-semibold text-text-primary">{member.name}</span> ({member.id})
            </p>
          </div>
          <button
            type="button"
            onClick={handleAttemptClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-card motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring outline-none cursor-pointer"
            aria-label={tManagerUi('cancel')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex border-b border-border bg-surface px-4 gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('personal')}
            className={`flex items-center gap-2 py-3 px-3 text-xs font-semibold border-b-2 motion-safe:transition-all whitespace-nowrap focus-visible:ring-2 focus-visible:ring-focus-ring outline-none cursor-pointer ${
              activeTab === 'personal' ? 'border-primary text-primary-text' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <User size={18} strokeWidth={2} aria-hidden="true" /> Personal & Contact
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('seat_locker')}
            className={`flex items-center gap-2 py-3 px-3 text-xs font-semibold border-b-2 motion-safe:transition-all whitespace-nowrap focus-visible:ring-2 focus-visible:ring-focus-ring outline-none cursor-pointer ${
              activeTab === 'seat_locker' ? 'border-primary text-primary-text' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <Armchair size={18} strokeWidth={2} aria-hidden="true" /> Seat & Locker
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guardian_goal')}
            className={`flex items-center gap-2 py-3 px-3 text-xs font-semibold border-b-2 motion-safe:transition-all whitespace-nowrap focus-visible:ring-2 focus-visible:ring-focus-ring outline-none cursor-pointer ${
              activeTab === 'guardian_goal' ? 'border-primary text-primary-text' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <GraduationCap size={18} strokeWidth={2} aria-hidden="true" /> Guardian & Goals
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('plan_status')}
            className={`flex items-center gap-2 py-3 px-3 text-xs font-semibold border-b-2 motion-safe:transition-all whitespace-nowrap focus-visible:ring-2 focus-visible:ring-focus-ring outline-none cursor-pointer ${
              activeTab === 'plan_status' ? 'border-primary text-primary-text' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <CreditCard size={18} strokeWidth={2} aria-hidden="true" /> Plan & Validity
          </button>
        </div>

        <form onSubmit={handleSubmit(onValidSubmit, onInvalidSubmit)} className="flex-1 overflow-y-auto p-6 space-y-4">
          {firstError && (
            <div
              id="manager-edit-member-error"
              role="alert"
              aria-live="assertive"
              className="p-3 rounded-lg bg-danger-bg border border-danger text-xs font-medium text-danger-text flex items-center gap-2"
            >
              <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
              <span>{firstError}</span>
            </div>
          )}

          <ManagerMembersDirectoryEditFormTabs
            activeTab={activeTab}
            formData={formData}
            memberId={member.id}
            originalSeat={member.seat}
            originalLocker={member.locker}
            tenantScope={tenantScope}
            onChange={handleChange}
            errorId={firstError ? 'manager-edit-member-error' : undefined}
          />

          <div className="pt-4 border-t border-border flex items-center justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={handleAttemptClose}
              className="mgr-btn-ghost min-h-11 cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
            >
              {tManagerUi('cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="mgr-btn-primary min-h-11 min-w-32 inline-flex items-center justify-center gap-1.5 cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={18} strokeWidth={2} aria-hidden="true" />}
              <span>{isSubmitting ? tManagerUi('saving') : tManagerUi('save_changes')}</span>
            </button>
          </div>
        </form>

        {showConfirmDiscard && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-discard-title"
            className="absolute inset-0 z-30 bg-page/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="bg-overlay border border-border rounded-xl p-5 max-w-sm w-full shadow-lg text-center space-y-3">
              <div className="mx-auto w-10 h-10 rounded-full bg-warning-bg flex items-center justify-center text-warning-text">
                <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              <h4 id="confirm-discard-title" className="text-sm font-bold text-text-primary">{tManagerUi('discard_changes_title')}</h4>
              <p className="text-xs text-text-secondary">{tManagerUi('discard_changes_body')}</p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmDiscard(false)}
                  className="mgr-btn-ghost min-h-11 text-xs cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
                >
                  {tManagerUi('keep_editing')}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDiscard}
                  className="min-h-11 px-3 py-1.5 rounded-lg text-xs font-bold bg-danger text-on-danger hover:opacity-90 motion-safe:transition-opacity cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
                >
                  {tManagerUi('discard_changes')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

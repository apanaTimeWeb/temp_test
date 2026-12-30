'use client';
// RESPONSIBILITY: Owns the validated member-create and member-edit form lifecycle for the directory page.

import useAdminMembersDirectoryUnsavedChangesGuard from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryUnsavedChangesGuard';
import { AdminMembersCreateSchema,type AdminMembersCreateFormValues,type AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import type { AdminMembersDirectoryMemberFormProps } from '@/app/frontend_admin/admin_members/members_directory/types/AdminMembersDirectoryComponentTypes';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

export default function AdminMembersDirectoryMemberForm({ model }: AdminMembersDirectoryMemberFormProps) {
  const t = useTranslations('ADMIN_MEMBERS');
  const router = useRouter();
  const { branches } = useAdminBranch();
  const editingMember: AdminMembersMember | null = model.editingMember;
  const memberOptions = model.memberOptions;
  const livePlanOptions = useMemo(() => {
    const names = new Set<string>();
    for (const p of memberOptions?.plans ?? []) if (p.name) names.add(p.name);
    for (const m of model.dummyMembers ?? []) if (m.plan && m.plan !== '—') names.add(m.plan);
    if (editingMember?.plan && editingMember.plan !== '—') names.add(editingMember.plan);
    return Array.from(names);
  }, [memberOptions?.plans, model.dummyMembers, editingMember?.plan]);
  const liveShiftOptions = useMemo(() => {
    const names = new Set<string>();
    for (const s of memberOptions?.shifts ?? []) if (s.name) names.add(s.name);
    for (const m of model.dummyMembers ?? []) if (m.shift && m.shift !== '—') names.add(m.shift);
    if (editingMember?.shift && editingMember.shift !== '—') names.add(editingMember.shift);
    return Array.from(names);
  }, [memberOptions?.shifts, model.dummyMembers, editingMember?.shift]);
  const liveSeatOptions = useMemo(() => {
    const codes = new Set<string>();
    for (const s of memberOptions?.seats ?? []) if (s.seatCode) codes.add(s.seatCode);
    if (editingMember?.seat && editingMember.seat !== '—') codes.add(editingMember.seat);
    return Array.from(codes);
  }, [memberOptions?.seats, editingMember?.seat]);
  const liveLockerOptions = useMemo(() => {
    const codes = new Set<string>();
    for (const l of memberOptions?.lockers ?? []) if (l.lockerCode) codes.add(l.lockerCode);
    if (editingMember?.locker && editingMember.locker !== '—') codes.add(editingMember.locker);
    return Array.from(codes);
  }, [memberOptions?.lockers, editingMember?.locker]);
  const isEditing = editingMember !== null;
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  const prefillName = !isEditing ? (model.prefillMember?.name ?? '') : '';
  const prefillPhone = !isEditing ? (model.prefillMember?.phone ?? '') : '';
  const prefillBranchName = !isEditing && model.prefillMember?.branchId
    ? (branches.find((b) => b.id === model.prefillMember?.branchId || b.name.toLowerCase() === model.prefillMember?.branchId?.toLowerCase())?.name ?? '')
    : '';
  const editingBranchName = useMemo(() => {
    const raw = editingMember?.branch?.trim() ?? '';
    if (!raw) return '';
    return branches.find((b) => b.id === raw || b.name.toLowerCase() === raw.toLowerCase())?.name ?? raw;
  }, [editingMember?.branch, branches]);
  const branchComboboxOptions = useMemo<ComboboxOption[]>(() => {
    const opts = branches.map((b): ComboboxOption => ({ value: b.name, label: b.name }));
    if (editingBranchName && !opts.some((o) => o.value === editingBranchName)) {
      opts.unshift({ value: editingBranchName, label: editingBranchName });
    }
    return opts;
  }, [branches, editingBranchName]);
  const defaults = useMemo<AdminMembersCreateFormValues>(() => editingMember
    ? { name: editingMember.name, email: editingMember.email, phone: editingMember.phone, plan: editingMember.plan, branch: editingBranchName, shift: editingMember.shift || '', seat: editingMember.seat || '', locker: editingMember.locker || '', category: editingMember.category || '', department: editingMember.department || '' }
    : { name: prefillName, email: '', phone: prefillPhone, plan: '', branch: prefillBranchName, shift: '', seat: '', locker: '', category: '', department: '' },
  [editingMember, editingBranchName, prefillName, prefillPhone, prefillBranchName]);

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting, isDirty }, reset } = useForm<AdminMembersCreateFormValues>({
    resolver: zodResolver(AdminMembersCreateSchema),
    defaultValues: defaults,
    mode: 'onBlur',
  });

  useEffect(() => {
    reset(defaults);
    setConfirmDiscard(false);
  }, [defaults, model.activeTab, reset]);

  const handleBlockedNavigation = useCallback((href: string) => {
    setPendingNavigation(href);
    setConfirmDiscard(true);
  }, []);

  const isCreating = !isEditing && model.activeTab === 'add';

  useAdminMembersDirectoryUnsavedChangesGuard(
    isDirty && (isEditing || isCreating),
    isSubmitting,
    handleBlockedNavigation,
  );

  const requestCancel = () => {
    if (isDirty) { setConfirmDiscard(true); return; }
    reset(defaults);
    if (isEditing) model.setEditingMember(null); else model.setActiveTab('all');
  };

  const discardDraft = () => {
    setConfirmDiscard(false);
    reset(defaults);
    const destination = pendingNavigation;
    setPendingNavigation(null);
    if (destination) { router.push(destination); return; }
    if (isEditing) model.setEditingMember(null); else model.setActiveTab('all');
  };

  const validationMessages: Record<string, string> = {
    'VALIDATION.MEMBER_NAME_TOO_SHORT': t('VALIDATION.MEMBER_NAME_TOO_SHORT'),
    'VALIDATION.MEMBER_NAME_TOO_LONG': t('VALIDATION.MEMBER_NAME_TOO_LONG'),
    'VALIDATION.MEMBER_EMAIL_INVALID': t('VALIDATION.MEMBER_EMAIL_INVALID'),
    'VALIDATION.MEMBER_EMAIL_TOO_LONG': t('VALIDATION.MEMBER_EMAIL_TOO_LONG'),
    'VALIDATION.MEMBER_PHONE_TOO_SHORT': t('VALIDATION.MEMBER_PHONE_TOO_SHORT'),
    'VALIDATION.MEMBER_PHONE_TOO_LONG': t('VALIDATION.MEMBER_PHONE_TOO_LONG'),
    'VALIDATION.MEMBER_PLAN_REQUIRED': t('VALIDATION.MEMBER_PLAN_REQUIRED'),
    'VALIDATION.MEMBER_PLAN_TOO_LONG': t('VALIDATION.MEMBER_PLAN_TOO_LONG'),
  };
  const validationMessage = (message?: string) => message ? validationMessages[message] ?? t('VALIDATION.UNKNOWN') : '';

  const submit = handleSubmit((values) => {
    const cleanedValues: AdminMembersCreateFormValues = {
      name: values.name,
      email: values.email,
      phone: values.phone,
      plan: values.plan,
      ...(values.branch?.trim() ? { branch: values.branch.trim() } : {}),
      ...(values.shift?.trim() ? { shift: values.shift.trim() } : {}),
      ...(isEditing
        ? {
            seat: values.seat?.trim() ?? '',
            locker: values.locker?.trim() ?? '',
            category: values.category?.trim() ?? '',
            department: values.department?.trim() ?? '',
          }
        : {
            ...(values.seat?.trim() ? { seat: values.seat.trim() } : {}),
            ...(values.locker?.trim() ? { locker: values.locker.trim() } : {}),
            ...(values.category?.trim() ? { category: values.category.trim() } : {}),
            ...(values.department?.trim() ? { department: values.department.trim() } : {}),
          }),
    };
    if (editingMember) model.handleSaveDemoMember(editingMember, cleanedValues);
    else model.handleAddMember(cleanedValues);
  });

  const renderFormFields = (isEditMode: boolean) => {
    const prefix = isEditMode ? 'admin-members-edit' : 'admin-members-create';
    return (
      <>
        <div className="grid gap-1 text-sm">
          <label htmlFor={`${prefix}-name`}>{t('FULL_NAME')}</label>
          <input id={`${prefix}-name`} className="admin-input" autoComplete="name" maxLength={120} aria-invalid={Boolean(errors.name)} {...register('name')} />
          {errors.name && <p className="text-sm text-danger-text" role="alert">{validationMessage(errors.name.message)}</p>}
        </div>
        <div className="grid gap-1 text-sm">
          <label htmlFor={`${prefix}-email`}>{t('EMAIL')}</label>
          <input id={`${prefix}-email`} readOnly={isEditMode} title={isEditMode ? 'Email cannot be changed after admission' : undefined} className={`admin-input ${isEditMode ? 'opacity-60 cursor-not-allowed' : ''}`} type="email" autoComplete="email" maxLength={254} aria-invalid={Boolean(errors.email)} {...register('email')} />
          {errors.email && <p className="text-sm text-danger-text" role="alert">{validationMessage(errors.email.message)}</p>}
        </div>
        <div className="grid gap-1 text-sm">
          <label htmlFor={`${prefix}-phone`}>{t('PHONE')}</label>
          <input
            id={`${prefix}-phone`}
            className="admin-input font-mono"
            type="tel"
            autoComplete="tel"
            maxLength={16}
            placeholder="Mobile number"
            aria-invalid={Boolean(errors.phone)}
            {...register('phone', {
              onChange: (e) => {
                const raw = String(e.target.value ?? '');
                const hasPlus = raw.startsWith('+');
                const digits = raw.replace(/\D/g, '').slice(0, 15);
                e.target.value = hasPlus ? `+${digits}` : digits;
              },
            })}
          />
          {errors.phone && <p className="text-sm text-danger-text" role="alert">{validationMessage(errors.phone.message)}</p>}
        </div>
        <div className="grid gap-1 text-sm">
          <label htmlFor={`${prefix}-plan`}>{t('MEMBERSHIP_PLAN')}</label>
          <input id={`${prefix}-plan`} list={`plan-opts-${prefix}`} className="admin-input" maxLength={120} aria-invalid={Boolean(errors.plan)} placeholder="Select or type plan..." {...register('plan')} />
          <datalist id={`plan-opts-${prefix}`}>{livePlanOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}</datalist>
          {errors.plan && <p className="text-sm text-danger-text" role="alert">{validationMessage(errors.plan.message)}</p>}
        </div>
        <div className="grid gap-1 text-sm">
          <label htmlFor={`${prefix}-seat`}>Seat No. (Optional)</label>
          <input id={`${prefix}-seat`} list={`seat-opts-${prefix}`} className="admin-input" placeholder="Select or type seat..." maxLength={50} {...register('seat')} />
          <datalist id={`seat-opts-${prefix}`}>{liveSeatOptions.map((code) => <option key={code} value={code}>{code}</option>)}</datalist>
        </div>
        <div className="grid gap-1 text-sm">
          <label htmlFor={`${prefix}-shift`}>Shift (Optional)</label>
          <input id={`${prefix}-shift`} list={`shift-opts-${prefix}`} className="admin-input" placeholder="Select or type shift..." maxLength={100} {...register('shift')} />
          <datalist id={`shift-opts-${prefix}`}>{liveShiftOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}</datalist>
        </div>
        <div className="grid gap-1 text-sm">
          <label htmlFor={`${prefix}-branch`}>Branch</label>
          <SearchableCombobox
            id={`${prefix}-branch`}
            options={branchComboboxOptions}
            value={watch('branch') || ''}
            onChange={(val) => setValue('branch', val, { shouldDirty: true, shouldValidate: true })}
            placeholder="Select Branch"
            searchPlaceholder="Search branch..."
            clearable={!isEditMode}
            disabled={isEditMode}
            countLabel="branches"
          />
        </div>
        <div className="grid gap-1 text-sm">
          <label htmlFor={`${prefix}-locker`}>Locker No. (Optional)</label>
          <input id={`${prefix}-locker`} list={`locker-opts-${prefix}`} className="admin-input" placeholder="Select or type locker..." maxLength={50} {...register('locker')} />
          <datalist id={`locker-opts-${prefix}`}>{liveLockerOptions.map((code) => <option key={code} value={code}>{code}</option>)}</datalist>
        </div>
        <div className="grid gap-1 text-sm">
          <label htmlFor={`${prefix}-category`}>{t('MEMBER_CATEGORY_OPTIONAL')}</label>
          <input id={`${prefix}-category`} className="admin-input" maxLength={64} {...register('category')} />
        </div>
        <div className="grid gap-1 text-sm">
          <label htmlFor={`${prefix}-department`}>{t('MEMBER_DEPARTMENT_OPTIONAL')}</label>
          <input id={`${prefix}-department`} className="admin-input" maxLength={80} {...register('department')} />
        </div>
      </>
    );
  };

  if (isEditing && editingMember) {
    return (
      <ModalPortal><div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-overlay-backdrop p-4">
        <section className="admin-card w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-overlay p-6" role="dialog" aria-modal="true" aria-labelledby="admin-members-edit-title">
          <h2 id="admin-members-edit-title" className="text-lg font-semibold">{t('MEMBER_EDIT_TITLE')}</h2>
          <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
            {renderFormFields(true)}
            <div className="sm:col-span-2 flex flex-wrap gap-2 pt-2">
              <button type="submit" className="admin-btn-primary min-h-11" aria-label={t('SAVE_DEMO_CHANGES')} disabled={isSubmitting}>
                Save Changes
              </button>
              <button type="button" className="admin-btn-ghost min-h-11" onClick={requestCancel}>{t('CANCEL')}</button>
            </div>
          </form>
          {confirmDiscard && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-overlay-backdrop p-4" role="presentation">
              <div role="alertdialog" aria-modal="true" aria-labelledby="admin-members-discard-title" className="w-full max-w-md rounded-xl border border-warning bg-overlay p-6 shadow-dialog">
                <h3 id="admin-members-discard-title" className="font-semibold text-text-primary">{t('UNSAVED_CHANGES_TITLE')}</h3>
                <p className="mt-2 text-text-secondary">{t('UNSAVED_CHANGES_DESCRIPTION')}</p>
                <div className="mt-4 flex justify-end gap-2">
                  <button type="button" className="admin-btn-ghost min-h-11" onClick={() => { setConfirmDiscard(false); setPendingNavigation(null); }}>{t('KEEP_EDITING')}</button>
                  <button type="button" className="admin-btn-danger min-h-11" onClick={discardDraft}>{t('DISCARD_CHANGES')}</button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div></ModalPortal>
    );
  }

  if (isCreating) {
    return (
      <section className="rounded-2xl border border-border bg-card p-5 md:p-6 shadow-card" aria-labelledby="admin-members-create-title">
        <h2 id="admin-members-create-title" className="text-lg font-semibold text-text-primary">{t('MEMBER_ADD_TITLE')}</h2>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
          {renderFormFields(false)}
          <div className="sm:col-span-2 flex flex-wrap gap-2 pt-2">
            <button type="submit" className="admin-btn-primary min-h-11" disabled={isSubmitting}>
              {t('MEMBER_ADD_SUBMIT')}
            </button>
            <button type="button" className="admin-btn-ghost min-h-11" onClick={requestCancel}>{t('CANCEL')}</button>
          </div>
        </form>
        {confirmDiscard && (
          <ModalPortal><div className="fixed inset-0 z-40 flex items-center justify-center bg-overlay-backdrop p-4" role="presentation">
            <div role="alertdialog" aria-modal="true" aria-labelledby="admin-members-create-discard-title" className="w-full max-w-md rounded-xl border border-warning bg-overlay p-6 shadow-dialog">
              <h3 id="admin-members-create-discard-title" className="font-semibold text-text-primary">{t('UNSAVED_CHANGES_TITLE')}</h3>
              <p className="mt-2 text-text-secondary">{t('UNSAVED_CHANGES_DESCRIPTION')}</p>
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" className="admin-btn-ghost min-h-11" onClick={() => { setConfirmDiscard(false); setPendingNavigation(null); }}>{t('KEEP_EDITING')}</button>
                <button type="button" className="admin-btn-danger min-h-11" onClick={discardDraft}>{t('DISCARD_CHANGES')}</button>
              </div>
            </div>
          </div></ModalPortal>
        )}
      </section>
    );
  }

  return null;
}

export type { AdminMembersDirectoryMemberFormProps };

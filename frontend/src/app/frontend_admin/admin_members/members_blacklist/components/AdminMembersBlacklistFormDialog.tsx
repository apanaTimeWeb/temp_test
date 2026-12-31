'use client';
// RESPONSIBILITY: AdminBlacklistFormDialog component owned by admin_blacklist.

import { ADMIN_MEMBERS_BLACKLIST_API } from '@/app/frontend_admin/admin_members/members_blacklist/config/admin_members_blacklist.url_config';
import { ADMIN_BLACKLIST_EMPTY_FORM } from '@/app/frontend_admin/admin_members/members_blacklist/constants/admin_members_blacklist.constants';
import { apiFetch } from '@/lib/api';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import useAdminMembersBlacklistUnsavedChangesGuard from '@/app/frontend_admin/admin_members/members_blacklist/hooks/useAdminMembersBlacklistUnsavedChangesGuard';
import {
  createAdminBlacklistFormSchema,
  type AdminBlacklistFormSchemaType,
  type AdminBlacklistValidationKey,
} from '@/app/frontend_admin/admin_members/members_blacklist/schemas/AdminMembersBlacklistSchema';
import type { AdminBlacklistFormDialogProps } from '@/app/frontend_admin/admin_members/members_blacklist/types/AdminMembersBlacklistTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save, ShieldAlert, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

/** Owns localized blacklist form state and accessible validation; does not perform persistence. */
export function AdminBlacklistFormDialog({ open, onOpenChange, onSubmit }: AdminBlacklistFormDialogProps) {
  const t = useTranslations('ADMIN_BLACKLIST');
  const tl = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const router = useRouter();
  const schema = useMemo(() => createAdminBlacklistFormSchema((key: AdminBlacklistValidationKey) => t(key)), [t]);
  const { selectedBranchId } = useAdminBranch();
  const [seatCodes, setSeatCodes] = useState<string[]>([]), [memberSearch, setMemberSearch] = useState(''), [debouncedMemberSearch, setDebouncedMemberSearch] = useState('');
  const [memberOptions, setMemberOptions] = useState<Array<{ id: string; name: string; smartId: string | null }>>([]);
  const [selectedMemberCache, setSelectedMemberCache] = useState<{ id: string; name: string; smartId: string | null } | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false), [pendingNavigation, setPendingNavigation] = useState<string | null>(null);
  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isDirty, isSubmitting } } = useForm<AdminBlacklistFormSchemaType>({
    resolver: zodResolver(schema),
    defaultValues: ADMIN_BLACKLIST_EMPTY_FORM,
  });
  const selectedBanDuration = watch('banDuration'), selectedBanScope = watch('banScope'), selectedMemberId = watch('memberId') ?? '', selectedIncidentDate = watch('incidentDate') ?? '';
  useEffect(() => {
    if (!open) { setMemberSearch(''); setDebouncedMemberSearch(''); setSelectedMemberCache(null); return; }
    const tmr = window.setTimeout(() => setDebouncedMemberSearch(memberSearch.trim()), 300);
    return () => window.clearTimeout(tmr);
  }, [open, memberSearch]);
  useEffect(() => {
    if (!open) return;
    let active = true;
    const qs = new URLSearchParams();
    if (selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL') qs.set('branchId', selectedBranchId);
    if (debouncedMemberSearch) qs.set('search', debouncedMemberSearch);
    void apiFetch<Array<{ id: string; name: string; smartId: string | null }>>(`/api/v1/admin/finance/payments/member-options${qs.toString() ? `?${qs.toString()}` : ''}`, { method: 'GET' })
      .then((res) => { if (active && res.success && Array.isArray(res.data)) setMemberOptions(res.data); }).catch(() => { if (active) setMemberOptions([]); });
    return () => { active = false; };
  }, [open, selectedBranchId, debouncedMemberSearch]);
  useEffect(() => {
    if (!open) { reset(ADMIN_BLACKLIST_EMPTY_FORM); return; }
    let active = true;
    const qs = selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL' ? `?branchId=${encodeURIComponent(selectedBranchId)}` : '';
    void apiFetch<{ success?: boolean; data?: Array<{ seatCode?: string }> }>(`${ADMIN_MEMBERS_BLACKLIST_API.SEAT_OPTIONS}${qs}`)
      .then((res) => { if (active && res?.success && Array.isArray(res.data)) setSeatCodes(Array.from(new Set(res.data.map((r) => String(r.seatCode ?? '').trim()).filter(Boolean)))); }).catch(() => { if (active) setSeatCodes([]); });
    return () => { active = false; };
  }, [open, reset, selectedBranchId]);
  const handleBlockedNavigation = useCallback((href: string) => { setPendingNavigation(href); setConfirmDiscard(true); }, []);
  useAdminMembersBlacklistUnsavedChangesGuard(isDirty && open, isSubmitting, handleBlockedNavigation);
  const requestClose = () => { if (isDirty) { setConfirmDiscard(true); return; } onOpenChange(false); };
  const discardDraft = () => {
    setConfirmDiscard(false);
    reset(ADMIN_BLACKLIST_EMPTY_FORM);
    const destination = pendingNavigation;
    setPendingNavigation(null);
    onOpenChange(false);
    if (destination) router.push(destination);
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (nextOpen) onOpenChange(true); else requestClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-danger-bg text-danger-text border border-danger">
              <ShieldAlert size={20} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-text-primary">{t('FORM_TITLE')}</DialogTitle>
              <p className="text-xs text-text-secondary mt-0.5">
                {selectedBanScope === 'BRANCH_SPECIFIC'
                  ? tl('FORM_SUBTITLE_BRANCH', 'Branch-Specific Disciplinary Expulsion & Blacklist Record')
                  : tl('FORM_SUBTITLE_NETWORK', 'Network-Wide Disciplinary Expulsion & Blacklist Record')}
              </p>
            </div>
          </div>
          <button type="button" className="admin-btn-icon min-h-11 min-w-11" aria-label={t('CLOSE_FORM')} onClick={requestClose}>
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <DialogDescription className="mt-2 text-xs text-text-secondary">{t('FORM_DESCRIPTION')}</DialogDescription>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-blacklist-name" className="admin-label">{t('NAME_LABEL')}</label>
              <input maxLength={120} id="admin-blacklist-name" {...register('name')} placeholder={tl('NAME_PLACEHOLDER', 'Student Full Name')} className="admin-input" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'admin-blacklist-name-error' : undefined} autoComplete="name" />
              {errors.name && <p id="admin-blacklist-name-error" className="admin-error" role="alert">{errors.name.message}</p>}
            </div>
            <div>
              <label htmlFor="admin-blacklist-phone" className="admin-label">{t('PHONE_LABEL')}</label>
              <input
                id="admin-blacklist-phone"
                {...register('phone', {
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 15);
                  },
                })}
                maxLength={15}
                placeholder={tl('PHONE_PLACEHOLDER', '10-15 digit mobile')}
                className="admin-input font-mono"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'admin-blacklist-phone-error' : undefined}
                inputMode="tel"
                autoComplete="tel"
              />
              {errors.phone && <p id="admin-blacklist-phone-error" className="admin-error" role="alert">{errors.phone.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-blacklist-category" className="admin-label">
                {tl('CATEGORY_LABEL', 'Disciplinary Violation Category')} <span className="text-danger-text">*</span>
              </label>
              <select id="admin-blacklist-category" {...register('category')} className="admin-input">
                <option value="THEFT_STOLEN_PROPERTY">{tl('CAT_OPT_THEFT', 'Theft / Stolen Property')}</option>
                <option value="INDISCIPLINE_MISCONDUCT">{tl('CAT_OPT_INDISCIPLINE', 'Gross Indiscipline & Misconduct')}</option>
                <option value="PHYSICAL_ALTERCATION">{tl('CAT_OPT_ALTERCATION', 'Physical Altercation / Threat')}</option>
                <option value="PROPERTY_VANDALISM">{tl('CAT_OPT_VANDALISM', 'Property Damage & Vandalism')}</option>
                <option value="UNAUTHORIZED_OCCUPANCY">{tl('CAT_OPT_OCCUPANCY', 'Unauthorized Occupancy / Proxy Seating')}</option>
                <option value="FEE_DEFAULT_FRAUD">{tl('CAT_OPT_FRAUD', 'Severe Fee Fraud / Fake Receipt')}</option>
                <option value="OTHER">{tl('CAT_OPT_OTHER', 'Other Disciplinary Violation')}</option>
              </select>
            </div>

            <div>
              <label htmlFor="admin-blacklist-scope" className="admin-label">
                {tl('ENFORCEMENT_SCOPE_LABEL', 'Enforcement Scope')} <span className="text-danger-text">*</span>
              </label>
              <select id="admin-blacklist-scope" {...register('banScope')} className="admin-input">
                <option value="NETWORK_WIDE">{tl('SCOPE_OPT_NETWORK', 'Network-Wide Bar (All Library Branches)')}</option>
                <option value="BRANCH_SPECIFIC">{tl('SCOPE_OPT_BRANCH', 'Branch Specific Only (Current Branch)')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-blacklist-duration" className="admin-label">{tl('BAN_DURATION_LABEL', 'Ban Duration')}</label>
              <select id="admin-blacklist-duration" {...register('banDuration')} className="admin-input">
                <option value="PERMANENT">{tl('DUR_PERMANENT', 'Permanent / Indefinite Bar')}</option>
                <option value="TEMPORARY_30_DAYS">{tl('DUR_30_DAYS', 'Temporary (30 Days Suspension)')}</option>
                <option value="TEMPORARY_90_DAYS">{tl('DUR_90_DAYS', 'Temporary (90 Days / 3 Months)')}</option>
                <option value="TEMPORARY_180_DAYS">{tl('DUR_180_DAYS', 'Temporary (180 Days / 6 Months)')}</option>
                <option value="TEMPORARY_1_YEAR">{tl('DUR_1_YEAR', 'Temporary (1 Year Expulsion)')}</option>
              </select>
            </div>

            <div>
              <label htmlFor="admin-blacklist-seat" className="admin-label">
                {t('PREVIOUS_SEAT_LABEL')} <span className="text-xs font-normal text-text-secondary">({tl('OPTIONAL', 'Optional')})</span>
              </label>
              <input maxLength={30} id="admin-blacklist-seat" list="admin-blacklist-seat-options" {...register('previousSeat')} placeholder={tl('SEAT_PLACEHOLDER', 'e.g. A-04 or Desk 12')} className="admin-input" />
              <datalist id="admin-blacklist-seat-options">
                {seatCodes.map((code) => (
                  <option key={code} value={code} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="admin-blacklist-member-id" className="admin-label">{tl('MEMBER_ID_LABEL', 'Link Member')} <span className="text-xs font-normal text-text-secondary">({tl('OPTIONAL', 'Optional')})</span></label>
              <SearchableCombobox
                id="admin-blacklist-member-id"
                value={selectedMemberId}
                search={memberSearch}
                onSearchChange={setMemberSearch}
                onChange={(val) => {
                  setValue('memberId', val, { shouldDirty: true, shouldValidate: true });
                  const found = memberOptions.find((m) => m.id === val) ?? null;
                  setSelectedMemberCache(found);
                  if (found && !watch('name')) setValue('name', found.name, { shouldDirty: true });
                }}
                options={(selectedMemberCache && !memberOptions.some((m) => m.id === selectedMemberCache.id) ? [selectedMemberCache, ...memberOptions] : memberOptions).map((m) => ({
                  value: m.id,
                  label: `${m.name}${m.smartId ? ` (${m.smartId})` : ''}`,
                }))}
                placeholder="Search & link member (optional)..."
                searchPlaceholder="Search student name or Smart ID..."
                clearable={true}
                countLabel="students"
              />
              {errors.memberId && <p id="admin-blacklist-member-id-error" className="admin-error" role="alert">{errors.memberId.message}</p>}
            </div>
            <div>
              <label htmlFor="admin-blacklist-incident-date" className="admin-label">{tl('INCIDENT_DATE_LABEL', 'Incident Date')} <span className="text-xs font-normal text-text-secondary">({tl('OPTIONAL', 'Optional')})</span></label>
              <input type="date" id="admin-blacklist-incident-date" {...register('incidentDate')} className="admin-input" aria-invalid={Boolean(errors.incidentDate)} aria-describedby={errors.incidentDate ? 'admin-blacklist-incident-date-error' : undefined} />
              {errors.incidentDate && <p id="admin-blacklist-incident-date-error" className="admin-error" role="alert">{errors.incidentDate.message}</p>}
            </div>
            {selectedBanDuration && selectedBanDuration !== 'PERMANENT' && (
              <div>
                <label htmlFor="admin-blacklist-valid-until" className="admin-label">{tl('BAN_VALID_UNTIL_LABEL', 'Ban Valid Until')} <span className="text-xs font-normal text-text-secondary">({tl('OPTIONAL', 'Optional')})</span></label>
                <input type="date" id="admin-blacklist-valid-until" min={selectedIncidentDate || undefined} {...register('banValidUntil')} className="admin-input" aria-invalid={Boolean(errors.banValidUntil)} aria-describedby={errors.banValidUntil ? 'admin-blacklist-valid-until-error' : undefined} />
                {errors.banValidUntil && <p id="admin-blacklist-valid-until-error" className="admin-error" role="alert">{errors.banValidUntil.message}</p>}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-danger bg-danger-bg p-4 space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-danger-text block">
              {tl('ENFORCEMENT_ACTIONS_HEADING', 'Immediate Disciplinary Enforcement Actions')}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label htmlFor="admin-blacklist-revoke-seat" className="flex min-h-11 items-center gap-2 text-text-primary cursor-pointer">
                <input id="admin-blacklist-revoke-seat" type="checkbox" {...register('revokeSeat')} className="h-4 w-4 shrink-0 rounded accent-danger" />
                <span>{tl('ENFORCE_REVOKE_SEAT', 'Revoke & vacate assigned seat immediately')}</span>
              </label>
              <label htmlFor="admin-blacklist-revoke-locker" className="flex min-h-11 items-center gap-2 text-text-primary cursor-pointer">
                <input id="admin-blacklist-revoke-locker" type="checkbox" {...register('revokeLocker')} className="h-4 w-4 shrink-0 rounded accent-danger" />
                <span>{tl('ENFORCE_REVOKE_LOCKER', 'Revoke & reclaim locker allocation')}</span>
              </label>
              <label htmlFor="admin-blacklist-block-biometric" className="flex min-h-11 items-center gap-2 text-text-primary cursor-pointer">
                <input id="admin-blacklist-block-biometric" type="checkbox" {...register('blockBiometric')} className="h-4 w-4 shrink-0 rounded accent-danger" />
                <span>{tl('ENFORCE_BLOCK_BIOMETRIC', 'Lock turnstiles & biometric access network-wide')}</span>
              </label>
              <label htmlFor="admin-blacklist-confiscate-deposit" className="flex min-h-11 items-center gap-2 text-text-primary cursor-pointer">
                <input id="admin-blacklist-confiscate-deposit" type="checkbox" {...register('confiscateDeposit')} className="h-4 w-4 shrink-0 rounded accent-danger" />
                <span>{tl('ENFORCE_CONFISCATE_DEPOSIT', 'Forfeit caution money towards damages')}</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-blacklist-location" className="admin-label">{tl('INCIDENT_LOCATION_LABEL', 'Incident Hall / Location')}</label>
              <input maxLength={160} id="admin-blacklist-location" {...register('incidentLocation')} placeholder={tl('INCIDENT_LOCATION_PLACEHOLDER', 'e.g. Silent Study Hall A, 2nd Floor')} className="admin-input" />
            </div>
            <div>
              <label htmlFor="admin-blacklist-fir" className="admin-label">{tl('FIR_REF_LABEL', 'Police Complaint / FIR Ref (Optional)')}</label>
              <input maxLength={60} id="admin-blacklist-fir" {...register('firRefNo')} placeholder={tl('FIR_REF_PLACEHOLDER', 'e.g. FIR-2026-SEC-092')} className="admin-input" />
            </div>
          </div>

          <div>
            <label htmlFor="admin-blacklist-reason" className="admin-label">{t('REASON_LABEL')}</label>
            <textarea maxLength={1000} id="admin-blacklist-reason" {...register('reason')} placeholder={tl('REASON_PLACEHOLDER', 'Describe the violation, evidence, or eyewitness reports...')} className="admin-textarea" aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'admin-blacklist-reason-error' : undefined} rows={3} />
            {errors.reason && <p id="admin-blacklist-reason-error" className="admin-error" role="alert">{errors.reason.message}</p>}
          </div>

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <button type="button" className="admin-btn-ghost min-h-11" onClick={requestClose}>{t('CANCEL')}</button>
            <button type="submit" className="admin-btn-danger min-h-11 disabled:cursor-not-allowed disabled:opacity-50" disabled={isSubmitting}>
              <Save size={18} strokeWidth={2} aria-hidden="true" /> {tl('SUBMIT_ENFORCE', 'Enforce Blacklist & Expel')}
            </button>
          </div>
        </form>

        {confirmDiscard && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-overlay-backdrop p-4" role="presentation">
            <div role="alertdialog" aria-modal="true" aria-labelledby="admin-blacklist-discard-title" className="w-full max-w-md rounded-xl border border-warning bg-overlay p-6 shadow-dialog">
              <h3 id="admin-blacklist-discard-title" className="font-semibold text-text-primary">{t('UNSAVED_CHANGES_TITLE')}</h3>
              <p className="mt-2 text-text-secondary">{t('UNSAVED_CHANGES_DESCRIPTION')}</p>
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" className="admin-btn-ghost min-h-11" onClick={() => { setConfirmDiscard(false); setPendingNavigation(null); }}>{t('KEEP_EDITING')}</button>
                <button type="button" className="admin-btn-danger min-h-11" onClick={discardDraft}>{t('DISCARD_CHANGES')}</button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export type { AdminBlacklistFormDialogProps };

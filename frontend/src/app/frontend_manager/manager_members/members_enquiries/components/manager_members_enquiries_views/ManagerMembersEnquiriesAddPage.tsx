'use client';
// RESPONSIBILITY: Render the canonical add-enquiry view and preserve incoming route query context.
// DATA FLOW: Enquiries Main -> AddPage -> enquiry form UI.
import { useManagerEnquiriesDialogFocus } from '@/app/frontend_manager/manager_members/members_enquiries/hooks/ManagerMembersEnquiriesDialogFocus';
import { logger } from '@/lib/logger';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { useTranslations } from 'next-intl';
import { useRef,useState,useMemo } from 'react';
import { getCurrentUser } from '@/lib/auth';

import {
  MANAGER_MEMBERS_ENQUIRIES_API,
  MANAGER_MEMBERS_ENQUIRIES_ROUTES,
} from '@/app/frontend_manager/manager_members/members_enquiries/config/manager_members_enquiries.url_config';
import { apiFetch } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';

import { useManagerMembersEnquiriesAdd } from '@/app/frontend_manager/manager_members/members_enquiries/hooks/useManagerMembersEnquiriesDetailAndAdd';
import { useManagerMembersEnquiriesConfirm } from '@/app/frontend_manager/manager_members/members_enquiries/hooks/useManagerMembersEnquiriesConfirm';
import { useManagerMembersEnquiriesUnsavedChangesGuard } from '@/app/frontend_manager/manager_members/members_enquiries/hooks/useManagerMembersEnquiriesUnsavedChangesGuard';
import {
  MANAGER_CRM_SOURCE_OPTIONS,
} from '@/app/frontend_manager/manager_members/members_enquiries/constants/ManagerMembersEnquiriesConstants';
import { managerCrmAddEnquirySchema,type ManagerMembersEnquiriesAddEnquiryFormData } from '@/app/frontend_manager/manager_members/members_enquiries/schemas/ManagerMembersEnquiriesSchema';
import type { ManagerMembersEnquiriesAddPageRouteProps } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesComponentTypes';
import {
  resolveSafeEnquiriesErrorMessage,
} from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesFormatting';
import { MultiSelectDropdown } from '@/components/ui/select/MultiSelectDropdown';
import { zodResolver } from '@hookform/resolvers/zod';
import { PhoneCall,Save,X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';



export default function ManagerMembersEnquiriesAddPage(_routeQuery: ManagerMembersEnquiriesAddPageRouteProps) {
  useModalScrollLock(true);
  const tManagerUi = useTranslations('manager.manager_enquiries.ui');
  const tErrors = useTranslations('manager.manager_enquiries.errors');
  const sourceLabel = (source: string) => ({ 'Walk-in': tManagerUi('source_walk_in'), WhatsApp: tManagerUi('source_whatsapp'), Referral: tManagerUi('source_referral'), 'Social Media': tManagerUi('source_social_media'), 'Phone Call': tManagerUi('source_phone_call'), 'Google Ads': tManagerUi('source_google_ads'), Instagram: tManagerUi('source_instagram'), Facebook: tManagerUi('source_facebook'), Other: tManagerUi('source_other') } as Record<string, string>)[source] ?? source;
  const [draftFeedback, setDraftFeedback] = useState<string | null>(null);
  const [selectedShifts, setSelectedShifts] = useState<string[]>([]);
  const router = useRouter();
  const dialogRef = useRef<HTMLElement>(null);
  const { confirm, dialog: unsavedConfirmDialog } = useManagerMembersEnquiriesConfirm();
  const tenantScope = useMemo(() => {
    const user = getCurrentUser('manager');
    return { tenantId: user?.tenantId ?? null, branchId: user?.branchId ?? null, userId: user?.id ?? null };
  }, []);
  const { submitEnquiry, isSubmitting } = useManagerMembersEnquiriesAdd(tenantScope);
  const shiftsQuery = useQuery({
    queryKey: ['manager', 'members_enquiries', 'shifts', tenantScope.tenantId ?? 'default', tenantScope.branchId ?? 'all'],
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiFetch<Array<{ id: string; name: string; startTime?: string; endTime?: string }>>(MANAGER_MEMBERS_ENQUIRIES_API.SHIFTS, { method: 'GET' });
      if (!res.success) {
        logger.warn('Failed to load branch shifts for enquiry form', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        return [];
      }
      return Array.isArray(res.data) ? res.data : [];
    },
  });
  const { register, handleSubmit, setValue, formState: { errors, isDirty } } = useForm<ManagerMembersEnquiriesAddEnquiryFormData>({
    resolver: zodResolver(managerCrmAddEnquirySchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { name: '', phone: '', preferredShift: '', source: '', handledBy: '', notes: '' },
  });
  const shiftSelectOptions = useMemo(() => {
    const seen = new Set<string>();
    const items: Array<{ value: string; label: string; subLabel?: string }> = [];
    for (const sh of shiftsQuery.data ?? []) {
      const cleanName = sh.name?.trim();
      if (!cleanName || cleanName.includes('+')) continue;
      const key = cleanName.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        value: cleanName,
        label: cleanName,
        ...(sh.startTime && sh.endTime ? { subLabel: `${sh.startTime.slice(0, 5)}–${sh.endTime.slice(0, 5)}` } : {}),
      });
    }
    return items;
  }, [shiftsQuery.data]);
  const handleSelectedShiftsChange = (next: string[]) => {
    setSelectedShifts(next);
    setValue('preferredShift', next.join(', '), { shouldDirty: true, shouldValidate: true });
  };


  useManagerMembersEnquiriesUnsavedChangesGuard({ isDirty, confirm, router, tManagerUi });
  const onValidateDraft = handleSubmit(async (values) => {
    try {
      await submitEnquiry({
        name: values.name.trim(),
        phone: values.phone.trim(),
        ...(values.preferredShift ? { preferredShift: values.preferredShift } : {}),
        ...(values.source ? { source: values.source } : {}),
        ...(values.handledBy ? { handledBy: values.handledBy } : {}),
        ...(values.notes?.trim() ? { notes: values.notes.trim() } : {}),
      });
      router.push(MANAGER_MEMBERS_ENQUIRIES_ROUTES.LIST);
    } catch (err) {
      setDraftFeedback(resolveSafeEnquiriesErrorMessage(err, tErrors, 'CREATE_FAILED'));
    }
  });
  const handleClose = () => {
    if (!isDirty) { router.push(MANAGER_MEMBERS_ENQUIRIES_ROUTES.LIST); return; }
    void confirm(tManagerUi('confirm_leave_with_unsaved_changes'), tManagerUi('cancel'), tManagerUi('continue')).then((confirmed) => {
      if (confirmed) router.push(MANAGER_MEMBERS_ENQUIRIES_ROUTES.LIST);
    });
  };
  useManagerEnquiriesDialogFocus(dialogRef, handleClose);

  return <>
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
      <div
        ref={dialogRef as unknown as React.RefObject<HTMLDivElement>}
        tabIndex={-1}
        className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4 max-h-[90vh] flex flex-col pointer-events-auto"
        role="dialog"
        aria-labelledby="crm-new-enquiry-title"
        aria-modal="true"
        data-route-view={_routeQuery.view}
        data-route-id={_routeQuery.id}
      >
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text flex items-center justify-center">
              <PhoneCall size={20} aria-hidden="true" />
            </div>
            <div>
              <h2 id="crm-new-enquiry-title" className="text-base font-bold text-primary-text">{tManagerUi('new_enquiry')}</h2>
              <p className="text-xs text-text-secondary">{tManagerUi('capture_a_new_prospective_student')}</p>
            </div>
          </div>
          <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-primary-text rounded-lg hover:bg-surface-zebra cursor-pointer" onClick={handleClose} title={tManagerUi('close')} aria-label={tManagerUi('close')}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {draftFeedback && <p className="crm-contract-warning text-xs p-2.5 rounded-xl bg-warning-bg border border-warning text-warning-text" role="status" aria-live="polite" data-testid="manager-crm-create-draft-feedback">{draftFeedback}</p>}
        <form onSubmit={onValidateDraft} noValidate className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
          <div className="space-y-3">
            <div className="crm-field">
              <label htmlFor="enq-name" className="crm-label crm-label--required font-semibold block mb-1">{tManagerUi('full_name')}</label>
              <input maxLength={100} id="enq-name" type="text" autoComplete="name" className={`mgr-input w-full${errors.name ? ' mgr-input-error' : ''}`} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'enq-name-error' : undefined} {...register('name')} />
              {errors.name && <p id="enq-name-error" className="crm-error text-danger-text mt-1" role="alert">{errors.name.message}</p>}
            </div>
            <div className="crm-field">
              <label htmlFor="enq-phone" className="crm-label crm-label--required font-semibold block mb-1">{tManagerUi('mobile_number')}</label>
              <div className="flex items-center gap-2">
                <span className="px-3 py-2 rounded-xl bg-surface-zebra border border-border text-xs font-mono text-text-secondary">+91</span>
                <input
                  id="enq-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="tel-national"
                  className={`mgr-input flex-1 font-mono${errors.phone ? ' mgr-input-error' : ''}`}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'enq-phone-error' : undefined}
                  {...register('phone', {
                    onChange: (e) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                    },
                  })}
                />
              </div>
              {errors.phone && <p id="enq-phone-error" className="crm-error text-danger-text mt-1" role="alert">{errors.phone.message}</p>}
            </div>
            <div className="crm-field">
              <label htmlFor="enq-shift" className="crm-label font-semibold block mb-1">{tManagerUi('preferred_shift')} <span className="text-text-secondary font-normal">{tManagerUi('optional')}</span></label>
              <MultiSelectDropdown
                id="enq-shift"
                name="preferredShift"
                aria-label={tManagerUi('preferred_shift')}
                data-testid="manager-enquiry-preferred-shift-multiselect"
                options={shiftSelectOptions}
                values={selectedShifts}
                onChange={handleSelectedShiftsChange}
                placeholder={tManagerUi('select_preferred_shifts_placeholder')}
                selectedCountLabel={(count) => tManagerUi('shifts_selected_count', { count })}
                selectAllLabel={tManagerUi('select_all_label')}
                clearLabel={tManagerUi('clear_label')}
                emptyMessage={tManagerUi('no_shifts_configured')}
              />
              {selectedShifts.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {selectedShifts.map((shiftName) => (
                    <span key={shiftName} className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-subtle px-2.5 py-1 text-xs font-semibold text-primary-text">
                      <span>{shiftName}</span>
                      <button
                        type="button"
                        onClick={() => handleSelectedShiftsChange(selectedShifts.filter((s) => s !== shiftName))}
                        aria-label={`Remove ${shiftName}`}
                        className="rounded-full p-0.5 hover:bg-surface-hover cursor-pointer"
                      >
                        <X size={12} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="crm-field">
              <label htmlFor="enq-source" className="crm-label font-semibold block mb-1">{tManagerUi('source')} <span className="text-text-secondary font-normal">{tManagerUi('optional')}</span></label>
              <select id="enq-source" className="mgr-select w-full" {...register('source')}>
                <option value="">{tManagerUi('how_did_they_find_us')}</option>
                {MANAGER_CRM_SOURCE_OPTIONS.map((source) => <option key={source} value={source}>{sourceLabel(source)}</option>)}
              </select>
            </div>
            <div className="crm-field">
              <label htmlFor="enq-handled-by" className="crm-label font-semibold block mb-1">{tManagerUi('handled_by')} <span className="text-text-secondary font-normal">{tManagerUi('optional')}</span></label>
              <input
                id="enq-handled-by"
                type="text"
                maxLength={80}
                className="mgr-input w-full"
                placeholder={tManagerUi('assign_a_staff_member')}
                {...register('handledBy')}
              />
            </div>
            <div className="crm-field">
              <label htmlFor="enq-notes" className="crm-label font-semibold block mb-1">{tManagerUi('notes')} <span className="text-text-secondary font-normal">{tManagerUi('optional')}</span></label>
              <textarea maxLength={1000} id="enq-notes" rows={2} className="mgr-input w-full resize-none" {...register('notes')} />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border shrink-0">
            <button type="button" className="inline-flex min-h-11 items-center px-4 py-2 text-xs font-semibold rounded-xl border border-border text-text-secondary hover:text-primary-text hover:bg-surface-zebra motion-safe:transition-colors cursor-pointer" onClick={handleClose}>{tManagerUi('cancel')}</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-on-primary hover:bg-primary-hover cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed">
              <Save size={14} aria-hidden="true" />{isSubmitting ? tManagerUi('saving') : tManagerUi('save_lead')}
            </button>
          </div>
        </form>
      </div>
    </div>
    {unsavedConfirmDialog}
  </>;
}

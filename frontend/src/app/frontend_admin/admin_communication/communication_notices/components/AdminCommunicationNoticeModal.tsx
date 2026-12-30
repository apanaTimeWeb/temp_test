'use client';

import { applyNoticePreset, type NoticePresetType } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticePresets';
import type { AdminCommunicationNoticeFormValues } from '@/app/frontend_admin/admin_communication/communication_notices/schemas/AdminCommunicationNoticesSchema';
import type { Notice } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import type { AdminBranchItem } from '@/app/frontend_admin/lib/adminBranchContext';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { formatLocalNoticeDateIso } from '@/app/frontend_admin/admin_communication/communication_notices/utils/AdminCommunicationNoticesDateUtils';
import { AlertTriangle, Bell, Building2, Mail, MessageSquare, Radio, Send, ShieldAlert, Smartphone, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

const NOTICE_QUICK_PRESETS: ReadonlyArray<{
  preset: NoticePresetType;
  emoji: string;
  labelKey: string;
  subtitleKey: string;
  boxClass: string;
  titleClass: string;
}> = [
  { preset: 'WEATHER', emoji: '🌧️', labelKey: 'NOTICE_PRESET_WEATHER_LABEL', subtitleKey: 'NOTICE_PRESET_WEATHER_SUBTITLE', boxClass: 'border-danger bg-danger-bg hover:opacity-90', titleClass: 'text-danger-text' },
  { preset: 'HOLIDAY', emoji: '🎉', labelKey: 'NOTICE_PRESET_HOLIDAY_LABEL', subtitleKey: 'NOTICE_PRESET_HOLIDAY_SUBTITLE', boxClass: 'border-warning bg-warning-bg hover:opacity-90', titleClass: 'text-warning-text' },
  { preset: 'POWER', emoji: '⚡', labelKey: 'NOTICE_PRESET_POWER_LABEL', subtitleKey: 'NOTICE_PRESET_POWER_SUBTITLE', boxClass: 'border-info bg-info-bg hover:opacity-90', titleClass: 'text-info-text' },
  { preset: 'SECURITY', emoji: '🛑', labelKey: 'NOTICE_PRESET_SECURITY_LABEL', subtitleKey: 'NOTICE_PRESET_SECURITY_SUBTITLE', boxClass: 'border-purple-text bg-purple-bg hover:opacity-90', titleClass: 'text-purple-text' },
];

const BROADCAST_CHANNELS = [
  { name: 'sendInApp' as const, labelKey: 'NOTICE_CHANNEL_IN_APP_LABEL', ariaKey: 'NOTICE_CHANNEL_IN_APP_ARIA', color: 'text-primary-text', Icon: Bell },
  { name: 'sendPush' as const, labelKey: 'NOTICE_CHANNEL_PUSH_LABEL', ariaKey: 'NOTICE_CHANNEL_PUSH_ARIA', color: 'text-purple-text', Icon: Smartphone },
  { name: 'sendWhatsApp' as const, labelKey: 'NOTICE_CHANNEL_WA_LABEL', ariaKey: 'NOTICE_CHANNEL_WA_ARIA', color: 'text-success-text', Icon: MessageSquare },
  { name: 'sendEmail' as const, labelKey: 'NOTICE_CHANNEL_EMAIL_LABEL', ariaKey: 'NOTICE_CHANNEL_EMAIL_ARIA', color: 'text-info-text', Icon: Mail },
  { name: 'sendSms' as const, labelKey: 'NOTICE_CHANNEL_SMS_LABEL', ariaKey: 'NOTICE_CHANNEL_SMS_ARIA', color: 'text-warning-text', Icon: Send },
] as const;

export interface AdminCommunicationNoticeModalProps {
  showAdd: boolean;
  showDiscardDialog: boolean;
  editItem: Notice | null;
  noticeForm: UseFormReturn<AdminCommunicationNoticeFormValues>;
  branches: readonly AdminBranchItem[];
  isEmergencyMode?: boolean;
  submitError?: string | null;
  onRequestClose: () => void;
  onDiscard: () => void;
  onStay: () => void;
  onSave: (values: AdminCommunicationNoticeFormValues) => void;
}

export function AdminCommunicationNoticeModal({
  showAdd,
  showDiscardDialog,
  editItem,
  noticeForm,
  branches,
  isEmergencyMode = false,
  submitError,
  onRequestClose,
  onDiscard,
  onStay,
  onSave,
}: AdminCommunicationNoticeModalProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');

  if (!showAdd) return null;

  const isEmergency = isEmergencyMode || noticeForm.watch('isEmergency');

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen) { if (showDiscardDialog) onStay(); else onRequestClose(); } }}>
      <DialogContent className={`relative w-full max-h-[85vh] overflow-y-auto rounded-xl border p-6 shadow-dialog max-w-2xl space-y-4 bg-overlay text-text-primary ${isEmergency ? 'border-danger' : 'border-border'}`}>
        {showDiscardDialog ? (
          <>
            <DialogTitle>{t('UNSAVED_CHANGES_TITLE')}</DialogTitle>
            <DialogDescription>{t('UNSAVED_CHANGES_DESCRIPTION')}</DialogDescription>
            <DialogFooter>
              <button
                type="button"
                className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                onClick={onStay}
              >
                {t('UNSAVED_CHANGES_STAY')}
              </button>
              <button
                type="button"
                className="min-h-11 rounded-md bg-danger px-4 py-2 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                onClick={onDiscard}
              >
                {t('UNSAVED_CHANGES_LEAVE')}
              </button>
            </DialogFooter>
          </>
        ) : (
          <>
            <button
              type="button"
              aria-label={t('NOTICE_ROW_CLOSE_FORM_ARIA')}
              data-testid="admin_communication-page-control-005"
              onClick={onRequestClose}
              className="absolute end-4 top-4 inline-flex min-h-11 min-w-11 items-center justify-center rounded-md p-1 text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring hover:text-danger-text"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2.5 mb-2">
              {isEmergency && (
                <div className="p-2 rounded-xl bg-danger-bg text-danger-text border border-danger shrink-0 motion-safe:animate-pulse">
                  <AlertTriangle size={20} aria-hidden="true" />
                </div>
              )}
              <div>
                <DialogTitle className="text-lg font-bold text-text-primary flex items-center gap-2">
                  <span>{editItem ? t('NOTICE_EDIT_DIALOG_TITLE') : isEmergency ? `🚨 ${t('NOTICE_EMERGENCY_DIALOG_TITLE')}` : t('NOTICE_CREATE_DIALOG_TITLE')}</span>
                </DialogTitle>
                {isEmergency && (
                  <p className="text-xs text-danger-text mt-0.5">
                    {t('NOTICE_EMERGENCY_DIALOG_SUBTITLE')}
                  </p>
                )}
              </div>
            </div>

            {isEmergency && (
              <div className="rounded-xl border border-danger bg-danger-bg p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-danger-text flex items-center gap-1.5">
                    <AlertTriangle size={13} aria-hidden="true" className="text-danger-text" />
                    {t('NOTICE_QUICK_PRESETS_TITLE')}
                  </span>
                  <span className="text-xs text-text-secondary">{t('NOTICE_QUICK_PRESETS_HINT')}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {NOTICE_QUICK_PRESETS.map((item) => (
                    <button
                      key={item.preset}
                      type="button"
                      onClick={() => applyNoticePreset(item.preset, noticeForm)}
                      className={`min-h-11 rounded-lg border p-2 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${item.boxClass}`}
                    >
                      <span className={`text-xs font-bold block truncate ${item.titleClass}`}><span aria-hidden="true">{item.emoji}</span> {t(item.labelKey)}</span>
                      <span className="text-xs text-text-secondary block truncate">{t(item.subtitleKey)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <DialogDescription className="sr-only">{t('NOTICE_FORM_DESCRIPTION')}</DialogDescription>
            <form onSubmit={noticeForm.handleSubmit(onSave)} noValidate className="flex flex-col gap-3.5 space-y-4">
              {submitError && (
                <p role="alert" data-testid="admin_communication-notice-modal-error" className="rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs font-semibold text-danger-text">
                  {submitError}
                </p>
              )}
              <div>
                <label htmlFor="admin-communication-notice-title" className="uppercase tracking-[0.07em] text-sm font-semibold mb-1 block text-text-primary">
                  {t('NOTICE_TITLE_LABEL')} <span className="text-danger-text">*</span>
                </label>
                <input
                  maxLength={160}
                  id="admin-communication-notice-title"
                  className="min-h-11 border-border bg-input text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 py-2 px-3 border rounded w-full"
                  placeholder={t('NOTICE_TITLE_PLACEHOLDER')}
                  aria-invalid={Boolean(noticeForm.formState.errors.title)}
                  aria-describedby={noticeForm.formState.errors.title ? 'admin-communication-notice-title-error' : undefined}
                  {...noticeForm.register('title')}
                />
                {noticeForm.formState.errors.title && (
                  <p id="admin-communication-notice-title-error" className="text-sm text-danger-text" role="alert">
                    {noticeForm.formState.errors.title.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="admin-communication-notice-branch" className="uppercase tracking-[0.07em] text-sm font-semibold mb-1 text-text-primary flex items-center gap-1.5">
                  <Building2 size={14} aria-hidden="true" className="text-primary-text" />
                  {t('NOTICE_TARGET_BRANCH_LABEL')}
                </label>
                <SearchableCombobox
                  id="admin-communication-notice-branch"
                  options={[
                    { value: 'All Branches', label: t('NOTICE_TARGET_BRANCH_ALL_OPTION') },
                    ...branches.map((b): ComboboxOption => ({
                      value: b.id,
                      label: b.name,
                      subLabel: b.code,
                    })),
                  ]}
                  value={noticeForm.watch('targetBranch')}
                  onChange={(val) => noticeForm.setValue('targetBranch', val, { shouldDirty: true, shouldValidate: true })}
                  placeholder={t('NOTICE_TARGET_BRANCH_PLACEHOLDER')}
                  searchPlaceholder={t('NOTICE_TARGET_BRANCH_SEARCH_PLACEHOLDER')}
                  clearable={false}
                  countLabel={t('NOTICE_BRANCH_COUNT_LABEL')}
                />
                <span className="mt-1 block text-xs text-text-secondary">
                  {t('NOTICE_TARGET_BRANCH_HELP')}
                </span>
              </div>

              <div>
                <label htmlFor="admin-communication-notice-message" className="uppercase tracking-[0.07em] text-sm font-semibold mb-1 block text-text-primary">
                  {t('NOTICE_MESSAGE_LABEL')} <span className="text-danger-text">*</span>
                </label>
                <textarea
                  maxLength={4000}
                  id="admin-communication-notice-message"
                  className="min-h-24 resize-y border-border bg-input text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 py-2 px-3 border rounded w-full"
                  rows={5}
                  placeholder={t('NOTICE_MESSAGE_PLACEHOLDER')}
                  aria-invalid={Boolean(noticeForm.formState.errors.message)}
                  aria-describedby={noticeForm.formState.errors.message ? 'admin-communication-notice-message-error' : undefined}
                  {...noticeForm.register('message')}
                />
                {noticeForm.formState.errors.message && (
                  <p id="admin-communication-notice-message-error" className="text-sm text-danger-text" role="alert">
                    {noticeForm.formState.errors.message.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="admin-communication-notice-valid-till" className="uppercase tracking-[0.07em] text-sm font-semibold mb-1 block text-text-primary">
                  {t('NOTICE_VALID_TILL_LABEL')} <span className="text-danger-text">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input id="admin-communication-notice-valid-till" type="date" min={editItem ? undefined : formatLocalNoticeDateIso()} className="min-h-11 border-border bg-input text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 py-2 px-3 border rounded w-full" aria-invalid={Boolean(noticeForm.formState.errors.validTill)} aria-describedby={noticeForm.formState.errors.validTill ? 'admin-communication-notice-valid-till-error' : undefined} {...noticeForm.register('validTill')} />
                  <select id="admin-communication-notice-priority" aria-label={t('NOTICE_PRIORITY_LABEL')} value={noticeForm.watch('priority') ?? (isEmergency ? 'EMERGENCY' : 'STANDARD')} onChange={(e) => { const next = e.target.value as 'STANDARD' | 'URGENT' | 'EMERGENCY'; noticeForm.setValue('priority', next, { shouldDirty: true, shouldValidate: true }); noticeForm.setValue('isEmergency', next === 'EMERGENCY', { shouldDirty: true }); }} className="min-h-11 border-border bg-input text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring py-2 px-3 border rounded w-full">
                    <option value="STANDARD">{t('NOTICE_PRIORITY_STANDARD')}</option>
                    <option value="URGENT">{t('NOTICE_PRIORITY_URGENT')}</option>
                    <option value="EMERGENCY">{t('NOTICE_PRIORITY_EMERGENCY')}</option>
                  </select>
                </div>
                {noticeForm.formState.errors.validTill && <p id="admin-communication-notice-valid-till-error" className="text-sm text-danger-text" role="alert">{noticeForm.formState.errors.validTill.message}</p>}
              </div>

              <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-primary-text" aria-hidden="true" />
                  <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
                    {t('NOTICE_MULTI_CHANNEL_TITLE')}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {BROADCAST_CHANNELS.map(({ name, labelKey, ariaKey, color, Icon }) => (
                    <label key={name} className="flex min-h-11 items-center gap-2.5 rounded-lg border border-border bg-surface p-2.5 cursor-pointer hover:bg-surface-hover motion-safe:transition-colors">
                      <input type="checkbox" aria-label={t(ariaKey)} {...noticeForm.register(name)} className={`rounded border-border ${color} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring h-4 w-4`} />
                      <span className={`flex items-center gap-1.5 text-xs font-semibold ${color}`}>
                        <Icon size={13} aria-hidden="true" />
                        <span>{t(labelKey)}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="rounded-lg bg-warning-bg border border-warning px-3 py-2 text-xs text-warning-text flex items-start gap-1.5">
                  <ShieldAlert size={14} aria-hidden="true" className="shrink-0 text-warning-text mt-0.5" />
                  <span><strong>{t('NOTICE_COST_PROTECTION_TITLE')}</strong> {t('NOTICE_COST_PROTECTION_DESC')}</span>
                </div>
              </div>

              <div className="flex-wrap border-border pt-3 mt-4 flex justify-end gap-3">
                <button
                  type="button"
                  data-testid="admin_communication-page-control-006"
                  onClick={onRequestClose}
                  className="min-h-11 px-4 py-2 border border-border text-text-primary rounded hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
                >
                  {t('NOTICE_CANCEL')}
                </button>
                <button
                  type="submit"
                  disabled={noticeForm.formState.isSubmitting}
                  data-testid="admin_communication-page-control-007"
                  className={`min-h-11 px-4 py-2 font-semibold rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${isEmergency ? 'bg-danger text-on-danger hover:opacity-90 shadow-lg' : 'bg-primary text-on-primary hover:bg-primary-hover'}`}
                >
                  {isEmergency ? `🚨 ${t('NOTICE_SUBMIT_EMERGENCY')}` : editItem ? t('NOTICE_SUBMIT_UPDATE') : t('NOTICE_SUBMIT_PUBLISH')}
                </button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
export default AdminCommunicationNoticeModal;

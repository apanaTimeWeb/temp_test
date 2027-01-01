'use client';
// RESPONSIBILITY: Stage selector with mandatory lostReason prompt when transitioning an enquiry to Lost.
// FLOW: AdminMembersEnquiriesEnquiryDetailPageView -> this component -> model.updateStatus

import { ADMIN_ENQUIRIES_ENQUIRY_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_enquiries/constants/admin_members_enquiries.constants';
import type { EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

interface AdminMembersEnquiriesStageControlProps {
  currentStatus: EnquiryStatus;
  statusBadgeCls: string;
  isUpdatingStatus: boolean;
  statusLabel: (status: string) => string;
  onUpdateStatus: (nextStatus: EnquiryStatus, extra?: { lostReason?: string }) => Promise<unknown>;
}

export function AdminMembersEnquiriesStageControl({
  currentStatus,
  statusBadgeCls,
  isUpdatingStatus,
  statusLabel,
  onUpdateStatus,
}: AdminMembersEnquiriesStageControlProps) {
  const t = useTranslations('ADMIN_ENQUIRIES');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const [showLostPrompt, setShowLostPrompt] = useState(false);
  const [lostReasonDraft, setLostReasonDraft] = useState('');
  const [lostReasonError, setLostReasonError] = useState('');

  const handleSelectChange = (nextStatus: EnquiryStatus) => {
    if (nextStatus === 'Lost' && currentStatus !== 'Lost') {
      setLostReasonDraft('');
      setLostReasonError('');
      setShowLostPrompt(true);
      return;
    }
    setShowLostPrompt(false);
    setLostReasonError('');
    void onUpdateStatus(nextStatus);
  };

  const handleConfirmLost = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = lostReasonDraft.trim();
    if (!trimmed) {
      setLostReasonError(tOr('DETAIL_LOST_REASON_REQUIRED', 'Please enter a reason before marking this enquiry as Lost.'));
      return;
    }
    setLostReasonError('');
    try {
      await onUpdateStatus('Lost', { lostReason: trimmed });
      setLostReasonDraft('');
      setShowLostPrompt(false);
    } catch {
      // Error toast handled by mutation hook; keep prompt open for retry.
    }
  };

  return (
    <div data-testid="admin_enquiries-AdminEnquiriesEnquiryDetailPageView-state-005" className="rounded-xl border border-border bg-surface-highlight p-4 space-y-3">
      <div>
        <label htmlFor="admin-enquiry-stage-select" className="text-xs font-semibold uppercase tracking-wider text-text-secondary block">
          {tOr('DETAIL_LIFECYCLE_STAGE', 'Current Lifecycle Stage')}
        </label>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <select
            id="admin-enquiry-stage-select"
            data-testid="admin_enquiries-AdminEnquiriesEnquiryDetailPageView-control-006"
            className="min-h-11 flex-1 rounded-lg border border-border bg-card px-3 py-2 text-sm font-semibold text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            value={showLostPrompt ? 'Lost' : currentStatus}
            disabled={isUpdatingStatus}
            onChange={(e) => handleSelectChange(e.target.value as EnquiryStatus)}
            aria-label={t('VIEW_CURRENT_STATUS')}
          >
            {ADMIN_ENQUIRIES_ENQUIRY_STATUS_VALUES.map((st) => (
              <option key={st} value={st} disabled={st === 'Converted' && currentStatus !== 'Converted'} className="bg-card text-text-primary">{statusLabel(st)}{st === 'Converted' && currentStatus !== 'Converted' ? ' (via Admission)' : ''}</option>
            ))}
          </select>
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${statusBadgeCls}`}>
            {isUpdatingStatus ? tOr('DETAIL_STAGE_SAVING', 'Saving...') : tOr('DETAIL_STAGE_BADGE', 'Stage')}
          </span>
        </div>
      </div>

      {showLostPrompt && (
        <form onSubmit={(e) => { void handleConfirmLost(e); }} className="space-y-2.5 border-t border-border pt-3">
          <label htmlFor="admin-enquiry-lost-reason" className="block text-xs font-semibold text-danger-text">
            {tOr('DETAIL_LOST_REASON_PROMPT', 'Reason for marking as Lost')}
          </label>
          <textarea
            id="admin-enquiry-lost-reason"
            data-testid="admin_enquiries-detail-lost-reason-input"
            rows={2}
            maxLength={255}
            required
            autoFocus
            value={lostReasonDraft}
            onChange={(e) => {
              setLostReasonDraft(e.target.value);
              if (lostReasonError) setLostReasonError('');
            }}
            placeholder={tOr('DETAIL_LOST_REASON_PLACEHOLDER', 'Enter reason why this prospect was lost...')}
            aria-invalid={Boolean(lostReasonError)}
            aria-describedby={lostReasonError ? 'admin-enquiry-lost-reason-error' : undefined}
            className="w-full rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {lostReasonError && (
            <p id="admin-enquiry-lost-reason-error" role="alert" className="text-xs font-medium text-danger-text">
              {lostReasonError}
            </p>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isUpdatingStatus}
              onClick={() => {
                setShowLostPrompt(false);
                setLostReasonDraft('');
                setLostReasonError('');
              }}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {tOr('CANCEL', 'Cancel')}
            </button>
            <button
              type="submit"
              data-testid="admin_enquiries-detail-lost-reason-confirm"
              disabled={isUpdatingStatus}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-danger px-3 py-1.5 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              {isUpdatingStatus && <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{tOr('DETAIL_CONFIRM_LOST', 'Confirm Lost')}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

'use client';
import type { ManagerMembersEnquiriesEnquiryActionsPanelProps } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesComponentTypes';
import type { ManagerMembersEnquiriesEnquiryStatus } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import { CheckCircle,MapPin,Ticket,XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

export function ManagerMembersEnquiriesEnquiryActionsPanel({
  status,
  statusOptions,
  statusLabels,
  unavailableMessage,
  currentStatusLabel,
  updateUnavailableLabel,
  updateLabel,
  onChangeStatus,
  isUpdatingStatus,
  actionsLabel,
  onConvert,
  alreadyConvertedLabel,
  convertLabel,
  alreadyLostLabel,
  markLostUnavailableLabel,
  onMarkLost,
  onSendDemoPass,
  onSendLocation,
}: ManagerMembersEnquiriesEnquiryActionsPanelProps) {
  const [draftStatus, setDraftStatus] = useState<ManagerMembersEnquiriesEnquiryStatus>(status);
  useEffect(() => {
    setDraftStatus(status);
  }, [status]);

  const canChangeStatus = Boolean(onChangeStatus) && status !== 'Converted';
  const buttonLabel = updateLabel ?? updateUnavailableLabel ?? 'Update';

  return (
    <>
      <section className="crm-card menq-surface-card rounded-2xl border p-5 shadow-lg mb-4" aria-labelledby="crm-detail-current-status-title">
        <h2 id="crm-detail-current-status-title" className="crm-section-label text-xs font-bold text-text-secondary uppercase tracking-wider mb-3">{currentStatusLabel}</h2>
        <div className="crm-status-row flex items-center gap-3">
          <div className="crm-select-wrap flex-1">
            <select
              id="crm-detail-status-select"
              name="status"
              className="crm-select menq-dark-select w-full border rounded-xl px-3 py-2 text-xs font-semibold text-primary-text outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value as ManagerMembersEnquiriesEnquiryStatus)}
              disabled={!canChangeStatus || isUpdatingStatus}
              aria-label={currentStatusLabel}
            >
              {statusOptions.map((option) => (
                <option
                  key={option}
                  value={option}
                  disabled={option === 'Converted' && status !== 'Converted'}
                  className="menq-dark-option"
                >
                  {statusLabels[option]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => onChangeStatus?.(draftStatus)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-on-primary border border-primary text-xs font-semibold cursor-pointer motion-safe:transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
            disabled={!canChangeStatus || draftStatus === status || isUpdatingStatus}
            title={!canChangeStatus ? unavailableMessage : undefined}
          >
            <CheckCircle size={14} aria-hidden="true" />
            {buttonLabel}
          </button>
        </div>
      </section>

      <section className="crm-card menq-surface-card crm-form-stack rounded-2xl border p-5 shadow-lg flex flex-col gap-3" aria-labelledby="crm-detail-actions-title">
        <h2 id="crm-detail-actions-title" className="crm-section-label text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">{actionsLabel}</h2>
        
        {/* 1. Convert to Admission */}
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-success hover:opacity-90 text-on-primary font-bold text-xs shadow-md motion-safe:transition-all hover:scale-[1.01] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={onConvert}
          disabled={status === 'Converted'}
        >
          <CheckCircle size={16} className="text-on-primary" aria-hidden="true" />
          {status === 'Converted' ? alreadyConvertedLabel : convertLabel}
        </button>

        {/* 2. 1-Click WhatsApp 1-Day Demo Pass */}
        {onSendDemoPass && (
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-info hover:opacity-90 text-on-primary font-bold text-xs shadow-md motion-safe:transition-all hover:scale-[1.01] cursor-pointer"
            onClick={onSendDemoPass}
          >
            <Ticket size={15} className="text-on-primary" aria-hidden="true" />
            1-Click WhatsApp Demo Pass (Free Trial)
          </button>
        )}

        {/* 3. 1-Click WhatsApp Location & Timings Pin */}
        {onSendLocation && (
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-primary-subtle border border-primary hover:bg-primary hover:text-on-primary text-primary-text font-bold text-xs motion-safe:transition-all cursor-pointer"
            onClick={onSendLocation}
          >
            <MapPin size={15} aria-hidden="true" />
            Send Location Pin & Timings (WhatsApp)
          </button>
        )}

        {/* 4. Mark as Lost Button */}
        {onMarkLost ? (
          <button
            type="button"
            className={`inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border text-xs font-bold motion-safe:transition-all ${
              status === 'Lost'
                ? 'bg-danger-bg border-danger text-danger opacity-50 cursor-not-allowed'
                : 'bg-danger-bg border-danger text-danger hover:opacity-90 cursor-pointer'
            }`}
            disabled={status === 'Lost'}
            onClick={onMarkLost}
            title={status === 'Lost' ? alreadyLostLabel : 'Mark Enquiry as Lost'}
          >
            <XCircle size={15} className="text-danger" aria-hidden="true" />
            {status === 'Lost' ? alreadyLostLabel : 'Mark as Lost'}
          </button>
        ) : (
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-danger-bg border border-danger text-danger font-bold text-xs opacity-75 cursor-not-allowed"
            disabled
            title={unavailableMessage}
          >
            <XCircle size={15} className="text-danger" aria-hidden="true" />
            {status === 'Lost' ? alreadyLostLabel : markLostUnavailableLabel}
          </button>
        )}
      </section>
    </>
  );
}

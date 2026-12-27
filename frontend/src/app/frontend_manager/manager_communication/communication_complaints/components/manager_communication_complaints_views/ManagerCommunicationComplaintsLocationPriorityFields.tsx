'use client';
// RESPONSIBILITY: Render localized seat/location tag quick-picks and priority toggle fields for Add Complaint modal.

import { MANAGER_COMMUNICATION_COMPLAINTS_LIMITS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import { Armchair } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationComplaintsLocationPriorityFieldsProps {
  seatTag: string;
  onSeatTagChange: (value: string) => void;
  quickLocationTags?: string[];
  priority: 'Normal' | 'Urgent';
  onPriorityChange: (value: 'Normal' | 'Urgent') => void;
}

export function ManagerCommunicationComplaintsLocationPriorityFields({
  seatTag,
  onSeatTagChange,
  quickLocationTags = [],
  priority,
  onPriorityChange,
}: ManagerCommunicationComplaintsLocationPriorityFieldsProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');

  return (
    <>
      <div className="p-3 rounded-xl bg-warning-bg border border-warning space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <label htmlFor="complaint-seat-tag" className="font-bold text-warning-text flex items-center gap-1.5">
            <Armchair size={13} aria-hidden="true" />
            <span>{tUi('field_seat_tag_label')}</span>
          </label>
          <span className="text-xs text-warning-text">{tUi('field_seat_tag_hint')}</span>
        </div>
        <input
          id="complaint-seat-tag"
          name="seatNumber"
          maxLength={MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.SEAT_MAX}
          type="text"
          className="min-h-11 w-full rounded-lg border border-warning bg-card px-3 text-xs font-semibold text-text-primary outline-none focus:border-border-focus"
          placeholder={tUi('field_seat_tag_placeholder')}
          value={seatTag}
          onChange={(e) => onSeatTagChange(e.target.value)}
        />
        {quickLocationTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            <span className="text-xs text-text-secondary self-center mr-1">{tUi('quick_tag_label')}</span>
            {quickLocationTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSeatTagChange(tag)}
                className={`min-h-11 text-xs px-2.5 py-1 rounded-md border font-mono motion-safe:transition-colors cursor-pointer ${
                  seatTag === tag
                    ? 'bg-card text-warning-text border-warning font-bold'
                    : 'bg-card text-text-secondary border-border hover:border-warning hover:text-text-primary'
                }`}
              >
                + {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <span className="font-semibold text-text-primary block">{tUi('field_priority_label')}</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onPriorityChange('Normal')}
            aria-pressed={priority === 'Normal'}
            className={`min-h-11 p-2.5 rounded-xl border text-left cursor-pointer motion-safe:transition-colors flex items-center gap-2 ${
              priority === 'Normal'
                ? 'font-bold bg-success-bg border-success text-success-text shadow-sm'
                : 'bg-card border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
            <span className="font-bold text-xs">{tUi('priority_normal')}</span>
          </button>

          <button
            type="button"
            onClick={() => onPriorityChange('Urgent')}
            aria-pressed={priority === 'Urgent'}
            className={`min-h-11 p-2.5 rounded-xl border text-left cursor-pointer motion-safe:transition-colors flex items-center gap-2 ${
              priority === 'Urgent'
                ? 'font-bold bg-danger-bg border-danger text-danger-text shadow-sm'
                : 'bg-card border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-danger motion-safe:animate-pulse" aria-hidden="true" />
            <span className="font-bold text-xs">{tUi('priority_urgent')}</span>
          </button>
        </div>
      </div>
    </>
  );
}

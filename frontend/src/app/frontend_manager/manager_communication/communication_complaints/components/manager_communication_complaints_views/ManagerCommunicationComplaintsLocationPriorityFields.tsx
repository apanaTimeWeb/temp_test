'use client';

import { MANAGER_COMPLAINT_QUICK_LOCATION_TAGS as QUICK_LOCATION_TAGS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import { Armchair } from 'lucide-react';

interface ManagerCommunicationComplaintsLocationPriorityFieldsProps {
  seatTag: string;
  onSeatTagChange: (value: string) => void;
  priority: 'Normal' | 'Urgent';
  onPriorityChange: (value: 'Normal' | 'Urgent') => void;
}

export function ManagerCommunicationComplaintsLocationPriorityFields({
  seatTag,
  onSeatTagChange,
  priority,
  onPriorityChange,
}: ManagerCommunicationComplaintsLocationPriorityFieldsProps) {
  return (
    <>
      <div className="p-3 rounded-xl bg-warning-bg border border-warning space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <label className="font-bold text-warning flex items-center gap-1.5">
            <Armchair size={13} className="text-warning" />
            <span>Seat / Hall / Cabin Location Tag *</span>
          </label>
          <span className="text-micro text-warning">e.g. Seat S-14 (Hall A)</span>
        </div>
        <input
          maxLength={100}
          type="text"
          required
          className="mgr-input text-xs font-semibold border-warning focus:border-warning"
          placeholder="e.g. Seat S-14 (Hall A) or Discussion Room"
          value={seatTag}
          onChange={(e) => onSeatTagChange(e.target.value)}
        />
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          <span className="text-micro text-text-secondary self-center mr-1">Quick Tag:</span>
          {QUICK_LOCATION_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSeatTagChange(tag)}
              className={`text-micro px-2 py-0.5 rounded-md border font-mono motion-safe:transition-colors cursor-pointer ${
                seatTag === tag
                  ? 'bg-warning-bg text-warning border-warning font-bold'
                  : 'bg-card text-text-secondary border-border hover:border-warning hover:text-text-primary'
              }`}
            >
              + {tag}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <label className="font-semibold text-text-primary block">Priority Level</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onPriorityChange('Normal')}
            className={`p-2.5 rounded-xl border text-left cursor-pointer motion-safe:transition-all flex items-center gap-2 ${
              priority === 'Normal'
                ? 'font-bold bg-success-bg border-success text-success shadow-sm'
                : 'bg-card border-border text-text-secondary hover:border-border-focus hover:text-text-primary'
            }`}
            aria-pressed={priority === 'Normal'}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-success" />
            <span className="font-bold text-xs">Normal Priority</span>
          </button>

          <button
            type="button"
            onClick={() => onPriorityChange('Urgent')}
            className={`p-2.5 rounded-xl border text-left cursor-pointer motion-safe:transition-all flex items-center gap-2 ${
              priority === 'Urgent'
                ? 'font-bold bg-danger-bg border-danger text-danger shadow-sm'
                : 'bg-card border-border text-text-secondary hover:border-border-focus hover:text-text-primary'
            }`}
            aria-pressed={priority === 'Urgent'}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-danger motion-safe:animate-pulse" />
            <span className="font-bold text-xs">Urgent Priority</span>
          </button>
        </div>
      </div>
    </>
  );
}

'use client';

// RESPONSIBILITY: Explicit batch-level coordinator, plan, payment mode, discount, and paid controls for group admission.
import { Users } from 'lucide-react';

export interface GroupBatchMetaState {
  batchName: string;
  coordinatorName: string;
  coordinatorPhone: string;
  planName: string;
  paymentMode: 'CASH' | 'UPI' | 'CARD' | 'BANK';
  discountRupees: string;
}

interface BatchMetaBarProps {
  meta: GroupBatchMetaState;
  memberCount: number;
  planOptions: string[];
  onChange: <K extends keyof GroupBatchMetaState>(key: K, value: GroupBatchMetaState[K]) => void;
}

export function ManagerMembersGroupAdmissionBatchMetaBar({
  meta,
  memberCount,
  planOptions,
  onChange,
}: BatchMetaBarProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 shrink-0 bg-surface-highlight p-3 sm:p-3.5 rounded-xl border border-border">
      <div className="sm:col-span-2 lg:col-span-1">
        <label htmlFor="grp-batch-name" className="text-xs font-semibold text-primary-text block mb-1">
          Group / Coaching Batch Reference
        </label>
        <div className="mgr-input-icon-wrap">
          <Users size={15} className="mgr-input-icon text-primary-text" />
          <input
            id="grp-batch-name"
            name="batchName"
            type="text"
            maxLength={80}
            className="mgr-input mgr-input-with-icon text-xs"
            placeholder="e.g. SSC CGL Study Circle"
            value={meta.batchName}
            onChange={(e) => onChange('batchName', e.target.value.slice(0, 80))}
          />
        </div>
      </div>

      <div>
        <label htmlFor="grp-coord-name" className="text-xs font-semibold text-primary-text block mb-1">
          Coordinator Name
        </label>
        <input
          id="grp-coord-name"
          name="coordinatorName"
          type="text"
          maxLength={120}
          className="mgr-input text-xs"
          placeholder="Optional (defaults to member #1)"
          value={meta.coordinatorName}
          onChange={(e) => onChange('coordinatorName', e.target.value.slice(0, 120))}
        />
      </div>

      <div>
        <label htmlFor="grp-coord-phone" className="text-xs font-semibold text-primary-text block mb-1">
          Coordinator Phone
        </label>
        <input
          id="grp-coord-phone"
          name="coordinatorPhone"
          type="tel"
          inputMode="numeric"
          maxLength={10}
          className="mgr-input text-xs font-mono"
          placeholder="10-digit (defaults to #1)"
          value={meta.coordinatorPhone}
          onChange={(e) => onChange('coordinatorPhone', e.target.value.replace(/\D/g, '').slice(0, 10))}
        />
      </div>

      <div>
        <label htmlFor="grp-batch-plan" className="text-xs font-semibold text-primary-text block mb-1">
          Batch Plan
        </label>
        <select
          id="grp-batch-plan"
          name="batchPlan"
          className="mgr-select text-xs"
          value={meta.planName}
          onChange={(e) => onChange('planName', e.target.value)}
        >
          {planOptions.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="grp-batch-mode" className="text-xs font-semibold text-primary-text block mb-1">
          Batch Payment Mode
        </label>
        <select
          id="grp-batch-mode"
          name="batchPaymentMode"
          className="mgr-select text-xs"
          value={meta.paymentMode}
          onChange={(e) => onChange('paymentMode', e.target.value as GroupBatchMetaState['paymentMode'])}
        >
          <option value="CASH">Cash</option>
          <option value="UPI">UPI</option>
          <option value="CARD">Card</option>
          <option value="BANK">Bank Transfer</option>
        </select>
      </div>

      <div>
        <label htmlFor="grp-batch-discount" className="text-xs font-semibold text-primary-text block mb-1">
          Group Discount ({memberCount} members)
        </label>
        <input
          id="grp-batch-discount"
          name="batchDiscount"
          type="number"
          min="0"
          step="1"
          className="mgr-input text-xs"
          placeholder="0"
          value={meta.discountRupees}
          onChange={(e) => onChange('discountRupees', e.target.value)}
        />
      </div>
    </div>
  );
}

'use client';
// RESPONSIBILITY: Explicit coordinator, plan, and payment-mode inputs for bulk CSV group admission (no silent [0]/CASH fallbacks).

import type { GroupAdmissionOptionsPayload } from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';

export interface BulkBatchMetaState {
  coordinatorName: string;
  coordinatorPhone: string;
  planName: string;
  paymentMode: string;
}

interface ManagerMembersGroupAdmissionBulkMetaBarProps {
  meta: BulkBatchMetaState;
  admissionOptions?: GroupAdmissionOptionsPayload | null;
  onChange: (patch: Partial<BulkBatchMetaState>) => void;
}

export function ManagerMembersGroupAdmissionBulkMetaBar({
  meta,
  admissionOptions,
  onChange,
}: ManagerMembersGroupAdmissionBulkMetaBarProps) {
  const plans = admissionOptions?.plans ?? [];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
      <div>
        <label className="mgr-label text-xs" htmlFor="bulk-coord-name">Coordinator Name *</label>
        <input id="bulk-coord-name" name="bulk_coord_name" type="text" required maxLength={120} className="mgr-input text-xs" placeholder="Group coordinator full name" value={meta.coordinatorName} onChange={(e) => onChange({ coordinatorName: e.target.value.slice(0, 120) })} />
      </div>
      <div>
        <label className="mgr-label text-xs" htmlFor="bulk-coord-phone">Coordinator Phone *</label>
        <input id="bulk-coord-phone" name="bulk_coord_phone" type="tel" inputMode="numeric" required maxLength={10} className="mgr-input text-xs font-mono" placeholder="10-digit mobile" value={meta.coordinatorPhone} onChange={(e) => onChange({ coordinatorPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
      </div>
      <div>
        <label className="mgr-label text-xs" htmlFor="bulk-plan-name">Membership Plan *</label>
        <select id="bulk-plan-name" name="bulk_plan_name" required className="mgr-input text-xs" value={meta.planName} onChange={(e) => onChange({ planName: e.target.value })}>
          <option value="">-- Select Plan --</option>
          {plans.map((plan) => (
            <option key={plan.id} value={plan.name}>{plan.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mgr-label text-xs" htmlFor="bulk-payment-mode">Payment Mode *</label>
        <select id="bulk-payment-mode" name="bulk_payment_mode" required className="mgr-input text-xs" value={meta.paymentMode} onChange={(e) => onChange({ paymentMode: e.target.value })}>
          <option value="">-- Select Payment Mode --</option>
          <option value="CASH">Cash</option>
          <option value="UPI">UPI</option>
          <option value="CARD">Card</option>
          <option value="BANK">Bank Transfer</option>
        </select>
      </div>
    </div>
  );
}

'use client';

import { ManagerMembersGroupAdmissionAdjacentClusterPanel } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionAdjacentClusterPanel';
import {
  ManagerMembersGroupAdmissionBatchMetaBar,
  type GroupBatchMetaState,
} from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionBatchMetaBar';
import { ManagerMembersGroupAdmissionCardView } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionCardView';
import { ManagerMembersGroupAdmissionTableView } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionTableView';
import type { GroupAdmissionOptionsPayload } from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import type { GroupBatchSubmitMeta } from '@/app/frontend_manager/manager_members/members_group_admission/hooks/useManagerMembersGroupAdmissionData';
import {
  autoAllocateAdjacentSeats,
  buildLiveSeatClusters,
} from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionAdjacentSeats';
import { validateGroupManualRows } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionValidation';
import { CheckCircle2, LayoutList, Plus, SlidersHorizontal, Users2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export interface GroupStudentEntry {
  id: string; name: string; phone: string; email: string; gender: 'Male' | 'Female' | 'Other';
  dob?: string; bloodGroup?: string; college?: string; address?: string; guardianName?: string;
  guardianPhone: string; emergencyPhone?: string; preparationFor: string; plan: string; shift: string;
  seatPreference: string; lockerPreference?: string; paymentMode?: string;
}

export interface ManagerMembersGroupAdmissionManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (batchName: string, students: GroupStudentEntry[], meta?: GroupBatchSubmitMeta) => void | Promise<void>;
  admissionOptions?: GroupAdmissionOptionsPayload | null;
  isSubmitting?: boolean;
}

function nextRowId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `row-${Math.random().toString(36).slice(2, 10)}`;
}

export function ManagerMembersGroupAdmissionManualModal({
  isOpen, onClose, onConfirm, admissionOptions, isSubmitting = false,
}: ManagerMembersGroupAdmissionManualModalProps) {
  const livePlanOptions = useMemo(() => (admissionOptions?.plans ?? []).map((p) => p.name).filter(Boolean), [admissionOptions]);
  const liveShiftOptions = useMemo(() => (admissionOptions?.shifts ?? []).map((s) => s.name).filter(Boolean), [admissionOptions]);
  const liveSeatClusters = useMemo(
    () => buildLiveSeatClusters(admissionOptions?.availableSeats ?? admissionOptions?.seats ?? []),
    [admissionOptions],
  );
  const liveSeatOptions = useMemo(
    () => liveSeatClusters.flatMap((c) => c.seats),
    [liveSeatClusters],
  );

  const [meta, setMeta] = useState<GroupBatchMetaState>({
    batchName: '', coordinatorName: '', coordinatorPhone: '', planName: '', paymentMode: 'CASH', discountRupees: '0',
  });
  const [viewStyle, setViewStyle] = useState<'card' | 'table'>('card');
  const [selectedClusterId, setSelectedClusterId] = useState<string>('');
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !isSubmitting) onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); openerRef.current?.focus(); };
  }, [isOpen, isSubmitting, onClose]);

  const [manualRows, setManualRows] = useState<GroupStudentEntry[]>([{
    id: nextRowId(), name: '', phone: '', email: '', gender: 'Male',
    plan: livePlanOptions[0] ?? '', shift: liveShiftOptions[0] ?? '', seatPreference: liveSeatOptions?.[0] ?? '',
    guardianPhone: '', preparationFor: 'UPSC Civil Services',
  }]);

  useEffect(() => {
    if (liveSeatClusters.length === 0) return;
    setSelectedClusterId((prev) => (prev && liveSeatClusters.some((c) => c.id === prev) ? prev : liveSeatClusters[0].id));
  }, [liveSeatClusters]);

  useEffect(() => {
    if (!admissionOptions) return;
    setMeta((prev) => ({
      ...prev,
      planName: prev.planName && livePlanOptions.includes(prev.planName) ? prev.planName : (livePlanOptions[0] ?? ''),
    }));
    setManualRows((prev) =>
      prev.map((row, idx) => ({
        ...row,
        plan: row.plan && livePlanOptions.includes(row.plan) ? row.plan : (livePlanOptions[0] ?? row.plan),
        shift: row.shift && liveShiftOptions.includes(row.shift) ? row.shift : (liveShiftOptions[0] ?? row.shift),
        seatPreference: row.seatPreference && liveSeatOptions.includes(row.seatPreference)
          ? row.seatPreference
          : (liveSeatOptions[idx] ?? liveSeatOptions[0] ?? ''),
      })),
    );
  }, [admissionOptions, livePlanOptions, liveShiftOptions, liveSeatOptions]);

  if (!isOpen) return null;

  const handleMetaChange = <K extends keyof GroupBatchMetaState>(key: K, value: GroupBatchMetaState[K]) => {
    setMeta((prev) => ({ ...prev, [key]: value }));
    if (key === 'planName') {
      setManualRows((prev) => prev.map((row) => ({ ...row, plan: String(value) })));
    }
  };

  const handleAllocateAdjacent = (clusterId: string = selectedClusterId) => {
    if (liveSeatOptions.length < manualRows.length) {
      toast.error(`Only ${liveSeatOptions.length} free seat(s) available for ${manualRows.length} student(s).`, { id: 'group-adjacent-insufficient' });
      return;
    }
    const seats = autoAllocateAdjacentSeats(manualRows.length, clusterId, liveSeatClusters);
    setManualRows(manualRows.map((row, idx) => ({ ...row, seatPreference: seats[idx] || row.seatPreference })));
    const nextClusterId = clusterId || liveSeatClusters[0]?.id || '';
    setSelectedClusterId(nextClusterId);
    const chosen = liveSeatClusters.find((c) => c.id === nextClusterId);
    toast.success(`Allocated ${seats.length} seats (${seats.join(', ')}) in ${chosen?.name || 'Available Zone'}`, { id: 'group-adjacent-alloc' });
  };

  const addStudent = () => {
    const nextIdx = manualRows.length;
    setManualRows([...manualRows, {
      id: nextRowId(), name: '', phone: '', email: '', gender: 'Male',
      plan: meta.planName || livePlanOptions[0] || '', shift: liveShiftOptions[0] ?? '',
      seatPreference: liveSeatOptions?.[nextIdx] ?? '',
      guardianPhone: '', preparationFor: 'General Competitive',
    }]);
  };

  const removeStudent = (index: number) => {
    if (manualRows.length <= 1) return;
    setManualRows(manualRows.filter((_, i) => i !== index));
  };

  const updateStudent = (index: number, field: keyof GroupStudentEntry, value: string) => {
    setManualRows((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };

  const handleConfirm = () => {
    if (isSubmitting) return;
    const validationError = validateGroupManualRows(manualRows);
    if (validationError) {
      toast.error(validationError.message, { id: validationError.id });
      const body = document.querySelector('[data-group-manual-body="true"]');
      if (body) {
        const inputs = body.querySelectorAll('input[required], input[type="tel"], input[type="text"]');
        for (const candidate of inputs) {
          if (candidate instanceof HTMLInputElement && (!candidate.value.trim() || !candidate.checkValidity())) {
            candidate.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
            candidate.focus({ preventScroll: true });
            break;
          }
        }
      }
      return;
    }
    const discountNum = Number(meta.discountRupees);
    const safeDiscount = Number.isFinite(discountNum) && discountNum >= 0 ? discountNum : 0;
    if (meta.coordinatorName.trim().length < 2 || meta.coordinatorPhone.replace(/\D/g, '').length < 10) {
      toast.error('Please enter coordinator name and a valid 10-digit coordinator phone.', { id: 'group-manual-bad-coord' });
      return;
    }
    if (!meta.planName || !meta.paymentMode) {
      toast.error('Please select a membership plan and payment mode.', { id: 'group-manual-bad-meta' });
      return;
    }
    void onConfirm(meta.batchName.trim() || 'Co-Study Group Batch', manualRows, {
      coordinatorName: meta.coordinatorName.trim(),
      coordinatorPhone: meta.coordinatorPhone.trim(),
      planName: meta.planName,
      paymentMode: meta.paymentMode,
      discountRupees: safeDiscount,
    });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-2 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="manual-group-modal-title" data-testid="manager-group-manual-modal">
      <div className="w-full max-w-4xl rounded-2xl border border-border bg-overlay p-3.5 sm:p-5 md:p-6 shadow-dialog space-y-4 max-h-[94vh] flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3 shrink-0">
          <div>
            <h2 id="manual-group-modal-title" className="text-lg sm:text-xl font-bold text-primary-text flex items-center gap-2">
              <Users2 size={22} className="text-primary-text shrink-0" />
              <span>Manual Group Admission Application</span>
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">Batch enrollment with explicit coordinator, shared batch plan, payment mode, and group discount</p>
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3">
            <div className="flex bg-floating p-1 rounded-lg border border-border text-xs">
              <button type="button" onClick={() => setViewStyle('card')} className={`min-h-11 px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5 motion-safe:transition-colors ${viewStyle === 'card' ? 'bg-card text-primary-text shadow-card' : 'text-text-secondary hover:text-primary-text'}`}>
                <LayoutList size={13} /> Detailed Form
              </button>
              <button type="button" onClick={() => setViewStyle('table')} className={`min-h-11 px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5 motion-safe:transition-colors ${viewStyle === 'table' ? 'bg-card text-primary-text shadow-card' : 'text-text-secondary hover:text-primary-text'}`}>
                <SlidersHorizontal size={13} /> Compact Roster
              </button>
            </div>
            <button type="button" onClick={onClose} disabled={isSubmitting} className="min-h-11 min-w-11 flex items-center justify-center text-text-secondary hover:text-primary-text p-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label="Close modal">
              <X size={20} />
            </button>
          </div>
        </div>

        <ManagerMembersGroupAdmissionBatchMetaBar meta={meta} memberCount={manualRows.length} planOptions={livePlanOptions} onChange={handleMetaChange} />
        <ManagerMembersGroupAdmissionAdjacentClusterPanel manualRows={manualRows} clusters={liveSeatClusters} selectedClusterId={selectedClusterId} onAllocateAdjacent={handleAllocateAdjacent} />

        <div data-group-manual-body="true" className="flex-1 overflow-y-auto space-y-4 pr-1">
          {viewStyle === 'card' ? (
            <ManagerMembersGroupAdmissionCardView manualRows={manualRows} updateStudent={updateStudent} removeStudent={removeStudent} shiftOptions={liveShiftOptions} planOptions={livePlanOptions} seatOptions={liveSeatOptions} />
          ) : (
            <ManagerMembersGroupAdmissionTableView manualRows={manualRows} updateStudent={updateStudent} removeStudent={removeStudent} shiftOptions={liveShiftOptions} planOptions={livePlanOptions} seatOptions={liveSeatOptions} />
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3 shrink-0 pt-3 border-t border-border">
          <button type="button" onClick={addStudent} disabled={isSubmitting} className="mgr-btn-ghost min-h-11 flex items-center justify-center gap-1.5 text-xs font-semibold py-2">
            <Plus size={15} /> Add Another Student
          </button>
          <div className="flex gap-2 sm:gap-3">
            <button type="button" onClick={onClose} disabled={isSubmitting} className="mgr-btn-ghost min-h-11 text-xs flex-1 sm:flex-initial py-2 px-3">Cancel</button>
            <button type="button" onClick={handleConfirm} disabled={isSubmitting} data-testid="manager-group-manual-submit" className="mgr-btn-primary min-h-11 flex items-center justify-center gap-2 text-xs flex-1 sm:flex-initial py-2 px-3 disabled:opacity-50">
              <CheckCircle2 size={16} /> {isSubmitting ? 'Registering...' : `Complete & Register (${manualRows.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

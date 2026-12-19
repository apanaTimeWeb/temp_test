'use client';

import { ManagerMembersGroupAdmissionAdjacentClusterPanel } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionAdjacentClusterPanel';
import { ManagerMembersGroupAdmissionCardView } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionCardView';
import { ManagerMembersGroupAdmissionTableView } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionTableView';
import {
  MANAGER_GROUP_SEAT_CLUSTERS,
  autoAllocateAdjacentSeats,
} from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionAdjacentSeats';
import { GROUP_SHIFT_OPTIONS, getGroupPlanOptions } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionFormatAndStorage';
import { validateGroupManualRows } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionValidation';
import type { GroupAdmissionOptionsPayload } from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import { CheckCircle2, LayoutList, Plus, SlidersHorizontal, Users, Users2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

export interface GroupStudentEntry {
  id: string;
  name: string;
  phone: string;
  email: string;
  gender: 'Male' | 'Female' | 'Other';
  dob?: string;
  bloodGroup?: string;
  college?: string;
  address?: string;
  guardianName?: string;
  guardianPhone: string;
  emergencyPhone?: string;
  preparationFor: string;
  plan: string;
  shift: string;
  seatPreference: string;
  lockerPreference?: string;
  paymentMode?: string;
}

export interface ManagerMembersGroupAdmissionManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (batchName: string, students: GroupStudentEntry[]) => void;
  admissionOptions?: GroupAdmissionOptionsPayload | null;
}

const PLAN_OPTIONS = getGroupPlanOptions();
const DEFAULT_PLAN = PLAN_OPTIONS[1] || PLAN_OPTIONS[0];

export function ManagerMembersGroupAdmissionManualModal({
  isOpen,
  onClose,
  onConfirm,
  admissionOptions,
}: ManagerMembersGroupAdmissionManualModalProps) {
  const livePlanOptions = useMemo(() => {
    if (admissionOptions?.plans?.length) return admissionOptions.plans.map((p) => p.name).filter(Boolean);
    return admissionOptions ? [] : PLAN_OPTIONS;
  }, [admissionOptions]);
  const liveShiftOptions = useMemo(() => {
    if (admissionOptions?.shifts?.length) return admissionOptions.shifts.map((s) => s.name).filter(Boolean);
    return admissionOptions ? [] : GROUP_SHIFT_OPTIONS;
  }, [admissionOptions]);
  const liveSeatOptions = useMemo(() => {
    if (!admissionOptions) return undefined;
    const rawSeats = admissionOptions.availableSeats ?? admissionOptions.seats ?? [];
    return rawSeats
      .filter((s) => !s.status || s.status === 'FREE')
      .map((s) => s.seatCode || s.seat_code || '')
      .filter(Boolean);
  }, [admissionOptions]);

  const [batchName, setBatchName] = useState('');
  const [viewStyle, setViewStyle] = useState<'card' | 'table'>('card');
  const [selectedClusterId, setSelectedClusterId] = useState<string>('row-a');
  const openerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!isOpen) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); openerRef.current?.focus(); };
  }, [isOpen, onClose]);
  const [manualRows, setManualRows] = useState<GroupStudentEntry[]>([{
    id: '1', name: '', phone: '', email: '', gender: 'Male',
    plan: admissionOptions ? (livePlanOptions[0] ?? '') : (livePlanOptions[0] || DEFAULT_PLAN),
    shift: admissionOptions ? (liveShiftOptions[0] ?? '') : (liveShiftOptions[0] || GROUP_SHIFT_OPTIONS[0]),
    seatPreference: admissionOptions ? (liveSeatOptions?.[0] ?? '') : (liveSeatOptions?.[0] || 'S-01'),
    guardianPhone: '', preparationFor: 'UPSC Civil Services',
  }]);

  useEffect(() => {
    if (!admissionOptions) return;
    setManualRows((prev) =>
      prev.map((row, idx) => ({
        ...row,
        plan: row.plan && livePlanOptions.includes(row.plan) ? row.plan : (livePlanOptions[0] ?? row.plan),
        shift: row.shift && liveShiftOptions.includes(row.shift) ? row.shift : (liveShiftOptions[0] ?? row.shift),
        seatPreference:
          row.seatPreference && (liveSeatOptions ?? []).includes(row.seatPreference)
            ? row.seatPreference
            : (liveSeatOptions?.[idx] ?? liveSeatOptions?.[0] ?? ''),
      })),
    );
  }, [admissionOptions, livePlanOptions, liveShiftOptions, liveSeatOptions]);

  if (!isOpen) return null;

  const handleAllocateAdjacent = (clusterId: string = selectedClusterId) => {
    const seats = liveSeatOptions && liveSeatOptions.length > 0
      ? liveSeatOptions.slice(0, manualRows.length)
      : autoAllocateAdjacentSeats(manualRows.length, clusterId);
    const updated = manualRows.map((row, idx) => ({
      ...row,
      seatPreference: seats[idx] || row.seatPreference,
    }));
    setManualRows(updated);
    setSelectedClusterId(clusterId);
    const chosen = MANAGER_GROUP_SEAT_CLUSTERS.find((c) => c.id === clusterId);
    toast.success(`Allocated ${manualRows.length} adjacent seats (${seats.join(', ')}) in ${chosen?.name || 'Selected Row'}!`, { id: 'group-adjacent-alloc' });
  };

  const addStudent = () => {
    const nextIdx = manualRows.length;
    const assignedSeat = liveSeatOptions && liveSeatOptions.length > 0
      ? (liveSeatOptions[nextIdx] || 'Any Seat')
      : (autoAllocateAdjacentSeats(nextIdx + 1, selectedClusterId)[nextIdx] || `S-${String(nextIdx + 1).padStart(2, '0')}`);
    setManualRows([
      ...manualRows,
      {
        id: String(Date.now()),
        name: '',
        phone: '',
        email: '',
        gender: 'Male',
        plan: admissionOptions ? (livePlanOptions[0] ?? '') : (livePlanOptions[0] || DEFAULT_PLAN),
        shift: admissionOptions ? (liveShiftOptions[0] ?? '') : (liveShiftOptions[0] || GROUP_SHIFT_OPTIONS[0]),
        seatPreference: admissionOptions ? (liveSeatOptions?.[nextIdx] ?? '') : assignedSeat,
        guardianPhone: '',
        preparationFor: 'General Competitive',
      },
    ]);
  };

  const removeStudent = (index: number) => {
    if (manualRows.length <= 1) return;
    setManualRows(manualRows.filter((_, i) => i !== index));
  };

  const updateStudent = (index: number, field: keyof GroupStudentEntry, value: string) => {
    const updated = [...manualRows];
    const target = updated[index];
    if (target) {
      // @ts-expect-error dynamic key assignment
      target[field] = value;
      setManualRows(updated);
    }
  };

  const handleConfirm = () => {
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

    onConfirm(batchName.trim() || 'Co-Study Group Batch', manualRows);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-2 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="manual-group-modal-title">
      <div className="w-full max-w-4xl rounded-2xl border border-border bg-overlay p-3.5 sm:p-5 md:p-6 shadow-dialog space-y-4 max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3 shrink-0">
          <div>
            <h2 id="manual-group-modal-title" className="text-lg sm:text-xl font-bold text-primary-text flex items-center gap-2">
              <Users2 size={22} className="text-primary-text shrink-0" />
              <span>Manual Group Admission Application</span>
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">Physical admission form simulation for batch/group enrollments</p>
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3">
            <div className="flex bg-floating p-1 rounded-lg border border-border text-xs">
              <button
                type="button"
                onClick={() => setViewStyle('card')}
                className={`min-h-11 px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5 motion-safe:transition-colors ${
                  viewStyle === 'card' ? 'bg-card text-primary-text shadow-card' : 'text-text-secondary hover:text-primary-text'
                }`}
              >
                <LayoutList size={13} /> Detailed Form View
              </button>
              <button
                type="button"
                onClick={() => setViewStyle('table')}
                className={`min-h-11 px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5 motion-safe:transition-colors ${
                  viewStyle === 'table' ? 'bg-card text-primary-text shadow-card' : 'text-text-secondary hover:text-primary-text'
                }`}
              >
                <SlidersHorizontal size={13} /> Compact Roster
              </button>
            </div>
            <button type="button" onClick={onClose} className="min-h-11 min-w-11 flex items-center justify-center text-text-secondary hover:text-primary-text p-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label="Close modal">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Batch Info */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0 bg-surface-highlight p-3 sm:p-3.5 rounded-xl border border-border">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-primary block mb-1">Group / Coaching Batch Reference</label>
            <div className="mgr-input-icon-wrap">
              <Users size={15} className="mgr-input-icon text-primary" />
              <input
                type="text"
                maxLength={80}
                className="mgr-input mgr-input-with-icon text-xs"
                placeholder="e.g. Drishti IAS Prelims Batch / SSC CGL Study Circle"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value.slice(0, 80))}
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-primary block mb-1">Total Members Enrolling</label>
            <div className="mgr-input text-xs font-bold text-primary flex items-center justify-between bg-card">
              <span>{manualRows.length} Students</span>
              <span className="text-xs font-normal text-success-text">Group Discount Eligible</span>
            </div>
          </div>
        </div>

        <ManagerMembersGroupAdmissionAdjacentClusterPanel
          manualRows={manualRows}
          selectedClusterId={selectedClusterId}
          onAllocateAdjacent={handleAllocateAdjacent}
        />

        {/* Form Body */}
        <div data-group-manual-body="true" className="flex-1 overflow-y-auto space-y-4 pr-1">
          {viewStyle === 'card' ? (
            <ManagerMembersGroupAdmissionCardView
              manualRows={manualRows}
              updateStudent={updateStudent}
              removeStudent={removeStudent}
              shiftOptions={liveShiftOptions}
              planOptions={livePlanOptions}
              seatOptions={liveSeatOptions}
            />
          ) : (
            <ManagerMembersGroupAdmissionTableView
              manualRows={manualRows}
              updateStudent={updateStudent}
              removeStudent={removeStudent}
              shiftOptions={liveShiftOptions}
              planOptions={livePlanOptions}
              seatOptions={liveSeatOptions}
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3 shrink-0 pt-3 border-t border-border">
          <button type="button" onClick={addStudent} className="mgr-btn-ghost min-h-11 flex items-center justify-center gap-1.5 text-xs font-semibold py-2">
            <Plus size={15} /> Add Another Student Application
          </button>
          <div className="flex gap-2 sm:gap-3">
            <button type="button" onClick={onClose} className="mgr-btn-ghost min-h-11 text-xs flex-1 sm:flex-initial py-2 px-3">
              Cancel
            </button>
            <button type="button" onClick={handleConfirm} className="mgr-btn-primary min-h-11 flex items-center justify-center gap-2 text-xs flex-1 sm:flex-initial py-2 px-3">
              <CheckCircle2 size={16} /> Complete & Register Group ({manualRows.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

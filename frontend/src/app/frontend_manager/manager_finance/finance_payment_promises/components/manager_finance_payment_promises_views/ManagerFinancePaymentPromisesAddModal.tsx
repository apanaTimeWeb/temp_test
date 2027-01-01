'use client';

import { useManagerFinancePaymentPromiseCandidateSearch } from '@/app/frontend_manager/manager_finance/finance_payment_promises/hooks/useManagerFinancePaymentPromiseCandidateSearch';
import { useManagerPaymentPromisesDialogFocus } from '@/app/frontend_manager/manager_finance/finance_payment_promises/hooks/ManagerFinancePaymentPromisesDialogFocus';
import { managerFinancePaymentPromiseAddSchema } from '@/app/frontend_manager/manager_finance/finance_payment_promises/schemas/ManagerFinancePaymentPromisesSchema';
import type { ManagerFinancePaymentPromiseCandidate, ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { formatPaymentPromisesLocalIsoDate } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesFormatting';
import { parsePromiseMajorToMinor } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesHelpers';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

const maskPhone = (raw: string) => { const d = raw.replace(/\D/g, ''); return d.length >= 5 ? `${d.slice(0, 2)}••• ••${d.slice(-3)}` : d ? '••••' : ''; };
import { AlertCircle,CheckCircle,IndianRupee,Plus,X } from 'lucide-react';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export interface ManagerFinancePaymentPromisesAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPromise?: (promise: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
  onCreatePromise?: (body: { memberId: string; promisedAmountMinor: number; expectedDate: string; notes?: string }) => Promise<void>;
  isSubmitting?: boolean;
  studentCandidates?: ManagerFinancePaymentPromiseCandidate[];
}

export function ManagerFinancePaymentPromisesAddModal({ isOpen, onClose, onAddPromise, onCreatePromise, isSubmitting = false, studentCandidates = [] }: ManagerFinancePaymentPromisesAddModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);
  const titleId = useId(), studentLabelId = useId(), studentSelectId = useId(), studentErrId = useId();
  const amountId = useId(), amountErrId = useId(), dateId = useId(), dateErrId = useId(), remarksId = useId();
  const [selectedStudentId, setSelectedStudentId] = useState(''), [studentName, setStudentName] = useState(''), [smartId, setSmartId] = useState(''), [amount, setAmount] = useState('');
  const [expectedDate, setExpectedDate] = useState(() => {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    return formatPaymentPromisesLocalIsoDate(nextWeek);
  });
  const [remarks, setRemarks] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ student?: string; amount?: string; date?: string }>({});

  useManagerPaymentPromisesDialogFocus(dialogRef, onClose, isOpen);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      setSelectedStudentId(''); setStudentName(''); setSmartId(''); setAmount('');
      setExpectedDate(formatPaymentPromisesLocalIsoDate(nextWeek)); setRemarks(''); setFieldErrors({});
    } else if (!isOpen) setFieldErrors({});
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  const { candidateSearch, setCandidateSearch, effectiveCandidates, setSelectedCandidateCache } = useManagerFinancePaymentPromiseCandidateSearch(isOpen, studentCandidates);

  const studentOptions: ComboboxOption[] = useMemo(() => {
    return effectiveCandidates.map((s) => ({
      value: s.id,
      label: s.smartId ? `${s.name} (${s.smartId})` : `${s.name} (${s.id})`,
      subLabel: s.seat ? `Seat ${s.seat}${s.phone ? ` · ${maskPhone(s.phone)}` : ''}` : s.phone ? maskPhone(s.phone) : undefined,
      badge: s.status,
    }));
  }, [effectiveCandidates]);

  if (!isOpen) return null;

  const handleSelectStudent = (val: string) => {
    if (!val) {
      setSelectedStudentId('');
      setSelectedCandidateCache(null);
      setStudentName('');
      setSmartId('');
      return;
    }
    const student = effectiveCandidates.find((s) => s.id === val);
    if (student) {
      setSelectedStudentId(student.id);
      setSelectedCandidateCache(student);
      setStudentName(student.name);
      setSmartId(student.smartId ?? student.id);
      if (student.dueFeeMinor && student.dueFeeMinor > 0) {
        setAmount(String(Math.max(1, Math.round(student.dueFeeMinor / 100))));
      }
      setFieldErrors((prev) => ({ ...prev, student: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = managerFinancePaymentPromiseAddSchema.safeParse({
      studentName,
      smartId,
      amount,
      expectedDate,
      remarks,
    });

    if (!result.success) {
      const errors: { student?: string; amount?: string; date?: string } = {};
      for (const issue of result.error.issues) {
        if (issue.path[0] === 'studentName') errors.student = issue.message;
        if (issue.path[0] === 'amount') errors.amount = issue.message;
        if (issue.path[0] === 'expectedDate') errors.date = issue.message;
      }
      setFieldErrors(errors); return;
    }

    const sanitizedAmountMinor = parsePromiseMajorToMinor(amount);
    if (!Number.isFinite(sanitizedAmountMinor) || sanitizedAmountMinor <= 0) {
      toast.error('Please enter a valid promised amount greater than 0.', { id: 'payment-promise-bad-amount' });
      return;
    }
    const normalizedExpectedDate = expectedDate || formatPaymentPromisesLocalIsoDate();
    const trimmedRemarks = remarks.trim() || undefined;

    if (onCreatePromise && selectedStudentId) {
      try {
        await onCreatePromise({
          memberId: selectedStudentId,
          promisedAmountMinor: sanitizedAmountMinor,
          expectedDate: normalizedExpectedDate,
          notes: trimmedRemarks,
        });
      } catch {
        return;
      }
    } else if (onAddPromise) {
      const newPromise: ManagerFinancePaymentPromisesPaymentPromiseSample = {
        id: crypto.randomUUID(),
        studentName: studentName.trim(),
        smartId: smartId || `LIB-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
        promisedAmount: sanitizedAmountMinor,
        expectedDate: normalizedExpectedDate,
        daysUntilDue: 7,
        status: 'pending',
        timesChanged: 0,
        remarks: trimmedRemarks || 'Student counter commitment recorded by branch manager.',
      };
      onAddPromise(newPromise);
    }

    setSelectedStudentId(''); setStudentName(''); setSmartId(''); setRemarks(''); setFieldErrors({}); onClose();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary-subtle text-primary-text flex items-center justify-center">
              <Plus size={18} />
            </div>
            <h2 id={titleId} className="text-base font-bold text-text-primary">
              Record Payment Commitment
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-focus-ring outline-none cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label id={studentLabelId} className="text-xs font-semibold text-text-primary block mb-1">
              Select Student *
            </label>
            <SearchableCombobox
              id={studentSelectId}
              options={studentOptions}
              value={selectedStudentId}
              search={candidateSearch}
              onSearchChange={setCandidateSearch}
              onChange={handleSelectStudent}
              placeholder="Search student by name or Smart ID..."
              searchPlaceholder="Type name or LIB-ID..."
              aria-label="Select student for payment promise"
              aria-invalid={Boolean(fieldErrors.student)}
              aria-describedby={fieldErrors.student ? studentErrId : undefined}
            />
            {fieldErrors.student && (
              <p id={studentErrId} role="alert" className="text-xs text-danger-text mt-1 flex items-center gap-1">
                <AlertCircle size={11} /> {fieldErrors.student}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={amountId} className="text-xs font-semibold text-text-primary block mb-1">
                Promised Amount (INR) *
              </label>
              <div className="relative">
                <IndianRupee size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                <input
                  id={amountId}
                  name="promisedAmount"
                  type="number"
                  step="0.01"
                  required
                  min="0.01"
                  aria-invalid={Boolean(fieldErrors.amount)}
                  aria-describedby={fieldErrors.amount ? amountErrId : undefined}
                  className="mgr-input pl-8 text-xs font-mono font-bold w-full focus-visible:ring-2 focus-visible:ring-focus-ring"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (fieldErrors.amount) setFieldErrors((p) => ({ ...p, amount: undefined }));
                  }}
                />
              </div>
              {fieldErrors.amount && (
                <p id={amountErrId} role="alert" className="text-xs text-danger-text mt-1 flex items-center gap-1">
                  <AlertCircle size={11} /> {fieldErrors.amount}
                </p>
              )}
            </div>
            <div>
              <label htmlFor={dateId} className="text-xs font-semibold text-text-primary block mb-1">
                Expected Date *
              </label>
              <input
                id={dateId}
                name="expectedDate"
                type="date"
                required
                aria-invalid={Boolean(fieldErrors.date)}
                aria-describedby={fieldErrors.date ? dateErrId : undefined}
                className="mgr-input text-xs w-full focus-visible:ring-2 focus-visible:ring-focus-ring"
                value={expectedDate}
                onChange={(e) => {
                  setExpectedDate(e.target.value);
                  if (fieldErrors.date) setFieldErrors((p) => ({ ...p, date: undefined }));
                }}
              />
              {fieldErrors.date && (
                <p id={dateErrId} role="alert" className="text-xs text-danger-text mt-1 flex items-center gap-1">
                  <AlertCircle size={11} /> {fieldErrors.date}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor={remarksId} className="text-xs font-semibold text-text-primary block mb-1">
              Reason / Remarks <span className="font-normal text-xs text-text-secondary">(Optional)</span>
            </label>
            <textarea maxLength={255}
              id={remarksId}
              name="remarks"
              rows={2}
              className="mgr-input text-xs resize-none w-full focus-visible:ring-2 focus-visible:ring-focus-ring"
              placeholder="e.g. Student requested grace period until bank transfer from parents..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !studentName.trim() || !amount.trim()}
              className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-sm motion-safe:transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <CheckCircle size={14} /> {isSubmitting ? 'Saving...' : 'Record Commitment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

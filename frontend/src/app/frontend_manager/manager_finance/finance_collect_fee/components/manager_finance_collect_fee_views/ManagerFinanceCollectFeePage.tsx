'use client';
import { ManagerFinanceCollectFeeEmptyState } from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_empty_states/ManagerFinanceCollectFeeEmptyState';
import { ManagerFinanceCollectFeeLoadingState } from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_empty_states/ManagerFinanceCollectFeeLoadingState';
import ManagerFinanceCollectFeeCollectionTypeCard from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeeCollectionTypeCard';
import ManagerFinanceCollectFeeCompositeCard from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeeCompositeCard';
import ManagerFinanceCollectFeeHeader from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeeHeader';
import { ManagerFinanceCollectFeePaymentDetailsCard } from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeePaymentDetailsCard';
import ManagerFinanceCollectFeePostPaymentModal from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeePostPaymentModal';
import { ManagerFinanceCollectFeeReceiptPreview } from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeeReceiptPreview';
import ManagerFinanceCollectFeeStudentInfo from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeeStudentInfo';
import { MANAGER_FINANCE_COLLECT_FEE_MODES, MANAGER_FINANCE_COLLECTION_TYPES, MANAGER_FINANCE_FEE_CATEGORIES, STANDARD_CYCLE_AMOUNTS, type ManagerFinanceCollectionType } from '@/app/frontend_manager/manager_finance/finance_collect_fee/constants/ManagerFinanceCollectFeeConstants';
import { useManagerCollectFeeFormatting } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/ManagerFinanceCollectFeeFormattingHook';
import { useManagerFinanceCollectFeeConfirm } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeConfirm';
import {
  type CollectFeeStudentRecord,
  type CollectFeeValidatedCoupon,
  useManagerFinanceCollectFeeData,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeData';
import { useManagerFinanceCollectFeeUnsavedChangesGuard } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeUnsavedChangesGuard';
import { managerFinanceCollectFeeDraftSchema, type ManagerFinanceCollectFeeDraft } from '@/app/frontend_manager/manager_finance/finance_collect_fee/schemas/ManagerFinanceCollectFeeDraftSchema';
import type { ManagerFinanceCollectFeeContractStatus, ManagerFinanceCollectFeeRouteQueryProps } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeComponentTypes';
import type { ManagerFinanceCollectFeeMode } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';
import { computeCollectionReconciliation, INITIAL_COMPOSITE_ITEMS } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeReconciliation';
import { calculateBillingCycleInfo, formatCollectFeeInr, getAvailableBillingMonths, paiseToRupees } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeUtilities';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { scrollAndFocusElement } from '@/lib/formValidationFocus';

export default function ManagerFinanceCollectFeePage(_routeQuery: ManagerFinanceCollectFeeRouteQueryProps) {
  const tManagerUi = useTranslations('manager.manager_collect_fee.ui');
  const router = useRouter();
  const { confirm, dialog: unsavedConfirmDialog } = useManagerFinanceCollectFeeConfirm();
  const { formatCurrency, toMinorUnits } = useManagerCollectFeeFormatting();
  const modeLabels: Record<ManagerFinanceCollectFeeMode, string> = { cash: tManagerUi('cash'), upi: tManagerUi('upi'), card: tManagerUi('card'), bank: tManagerUi('bank_transfer') };
  const todayDateStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const currentYearMonth = useMemo(() => `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`, []);
  const availableMonths = useMemo(() => getAvailableBillingMonths(6), []);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const blurTimerRef = useRef<number | null>(null);
  useEffect(() => () => { if (blurTimerRef.current !== null) window.clearTimeout(blurTimerRef.current); }, []);
  useEffect(() => { const timeout = setTimeout(() => setDebouncedSearch(search), 300); return () => clearTimeout(timeout); }, [search]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeStudentIndex, setActiveStudentIndex] = useState(-1);
  const [selectedStudent, setSelectedStudent] = useState<CollectFeeStudentRecord | null>(null);
  const [studentValidationError, setStudentValidationError] = useState(false);
  const {
    students: liveStudents,
    studentPlan,
    validateCoupon,
    submitCollection,
    isLoading,
    isSubmitting,
    error: lookupError,
    refetch,
  } = useManagerFinanceCollectFeeData(debouncedSearch, todayDateStr, {}, selectedStudent?.id ?? null);

  const hydratedSelectedStudent = useMemo<CollectFeeStudentRecord | null>(() => {
    if (!selectedStudent) return null;
    if (!studentPlan || String(studentPlan.studentId) !== String(selectedStudent.id)) return selectedStudent;
    return {
      ...selectedStudent,
      plan: studentPlan.planName ?? selectedStudent.plan,
      dueAmount: studentPlan.dueFeeMinor ?? selectedStudent.dueAmount,
      validUpto: studentPlan.expiryDate ?? selectedStudent.validUpto,
    };
  }, [selectedStudent, studentPlan]);

  const { register, watch, setValue, reset, handleSubmit, formState } = useForm<ManagerFinanceCollectFeeDraft>({
    resolver: zodResolver(managerFinanceCollectFeeDraftSchema),
    defaultValues: { member: '', amount: '', mode: 'cash', txnId: '', couponCode: '', lateFee: '', monthsToRenew: '1', remark: '', feeCategory: 'seat_fee', collectionType: 'monthly', billingMonth: currentYearMonth, paymentDate: todayDateStr },
    mode: 'onChange',
  });
  const { amount, mode, txnId, couponCode, lateFee, monthsToRenew, remark, feeCategory, billingMonth, paymentDate, collectionType } = watch();
  const setDraftValue = useCallback(
    (k: keyof ManagerFinanceCollectFeeDraft, v: string) => setValue(k, v as never, { shouldDirty: true, shouldValidate: true }),
    [setValue],
  );

  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponStatus, setCouponStatus] = useState<ManagerFinanceCollectFeeContractStatus>('idle');
  const [appliedCoupon, setAppliedCoupon] = useState<CollectFeeValidatedCoupon | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [lateFeeOverride, setLateFeeOverride] = useState(false);
  const [isCustomDuration, setIsCustomDuration] = useState(false);
  const [collectedBy, setCollectedBy] = useState('Branch Manager');
  const [receiptNumber, setReceiptNumber] = useState('REC-000000');
  useEffect(() => { setReceiptNumber(`REC-${Date.now().toString().slice(-6)}`); }, []);
  const [isPostPaymentModalOpen, setIsPostPaymentModalOpen] = useState(false);
  const [lastPaidReceipt, setLastPaidReceipt] = useState<{ receiptNumber: string; studentName: string; smartId: string; phone: string; totalAmount: number; paymentMode: string; txnId?: string; billingPeriod?: string; lineItems: { id: string; label: string; amount: number }[] } | null>(null);
  const [compositeEnabled, setCompositeEnabled] = useState(false);
  const [compositeItems, setCompositeItems] = useState(INITIAL_COMPOSITE_ITEMS);

  useEffect(() => {
    if (_routeQuery.id || _routeQuery.name || _routeQuery.smartId) {
      const matched = liveStudents.find(
        (s) =>
          (_routeQuery.id && String(s.id) === String(_routeQuery.id)) ||
          (_routeQuery.smartId && s.smartId.toLowerCase() === _routeQuery.smartId.toLowerCase()) ||
          (_routeQuery.name && s.name.toLowerCase().includes(_routeQuery.name.toLowerCase()))
      );
      if (matched) {
        setSelectedStudent(matched);
        setSearch(matched.name);
        setValue('member', String(matched.id));
      } else {
        setSelectedStudent(null);
        setSearch(_routeQuery.name || _routeQuery.smartId || '');
        setValue('member', '');
      }
    }
    if (_routeQuery.amount) setDraftValue('amount', _routeQuery.amount);
  }, [_routeQuery.id, _routeQuery.name, _routeQuery.smartId, _routeQuery.amount, liveStudents, setDraftValue, setValue]);

  const billingCycleInfo = useMemo(() => calculateBillingCycleInfo(billingMonth || currentYearMonth, Number(monthsToRenew) || 1), [billingMonth, currentYearMonth, monthsToRenew]);
  const activeCategory = useMemo(() => MANAGER_FINANCE_FEE_CATEGORIES.find((c) => c.id === (feeCategory || 'seat_fee')) || MANAGER_FINANCE_FEE_CATEGORIES[0], [feeCategory]);
  const activeCollectionOption = useMemo(() => MANAGER_FINANCE_COLLECTION_TYPES.find((c) => c.id === (collectionType || 'monthly')) || MANAGER_FINANCE_COLLECTION_TYPES[0], [collectionType]);
  const hasUnsavedCollectionDraft = Boolean((selectedStudent && (amount || formState.isDirty)) || amount || txnId || couponCode || lateFee || remark || monthsToRenew !== '1' || feeCategory !== 'seat_fee' || collectionType !== 'monthly');
  // Guard contract: if (confirmed) router.push(`${next.pathname}${next.search}${next.hash}`);
  useManagerFinanceCollectFeeUnsavedChangesGuard({ isDirty: hasUnsavedCollectionDraft, confirm, router, tManagerUi });

  const filteredStudents = liveStudents.filter((s) => !debouncedSearch.trim() || s.name.toLowerCase().includes(debouncedSearch.toLowerCase().trim()) || s.smartId.toLowerCase().includes(debouncedSearch.toLowerCase().trim()) || s.phone.includes(debouncedSearch.trim()));

  const liveMonthlyRate =
    studentPlan?.planPriceMinor && studentPlan.planPriceMinor > 0
      ? Math.round(studentPlan.planPriceMinor / 100)
      : 0;
  const resolveCycleRate = useCallback(
    (d: string): number => {
      const m = Number(d);
      if (liveMonthlyRate > 0 && Number.isFinite(m) && m > 0) return liveMonthlyRate * m;
      return STANDARD_CYCLE_AMOUNTS[d] ?? (m > 0 ? m * 1200 : 1200);
    },
    [liveMonthlyRate],
  );

  function applyCollectionType(type: ManagerFinanceCollectionType, student = selectedStudent, duration = monthsToRenew) {
    setDraftValue('collectionType', type);
    if (type === 'dues') { setDraftValue('amount', String(student ? paiseToRupees(student.dueAmount) : 0)); setDraftValue('feeCategory', 'seat_fee'); setDraftValue('lateFee', ''); }
    else if (type === 'monthly') { setDraftValue('amount', String(resolveCycleRate(duration))); setDraftValue('feeCategory', 'seat_fee'); setDraftValue('lateFee', ''); }
    else if (type === 'fine') { setDraftValue('amount', '200'); setDraftValue('feeCategory', 'fine'); setDraftValue('lateFee', '200'); }
    else if (type === 'partial') { setDraftValue('amount', String(Math.round((student && student.dueAmount > 0 ? paiseToRupees(student.dueAmount) : 1200) / 2))); setDraftValue('feeCategory', 'seat_fee'); }
    else if (type === 'locker') { setDraftValue('amount', '400'); setDraftValue('feeCategory', 'locker_fee'); setDraftValue('lateFee', ''); }
  }

  function selectStudent(student: CollectFeeStudentRecord) {
    setSelectedStudent(student); setStudentValidationError(false); setSearch(student.name); setShowDropdown(false); setActiveStudentIndex(-1);
    setAppliedCoupon(null); setCouponDiscount(0); setCouponStatus('idle'); setCouponFeedback(null);
    setValue('member', String(student.id), { shouldDirty: true, shouldValidate: true });
    applyCollectionType(student.dueAmount > 0 ? 'dues' : 'monthly', student);
  }

  function handleStudentSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') { if (showDropdown) { event.preventDefault(); setShowDropdown(false); setActiveStudentIndex(-1); } return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!showDropdown || filteredStudents.length === 0) return;
      event.preventDefault();
      setActiveStudentIndex((curr) => event.key === 'ArrowDown' ? (curr < 0 ? 0 : (curr + 1) % filteredStudents.length) : (curr < 0 ? filteredStudents.length - 1 : (curr - 1 + filteredStudents.length) % filteredStudents.length));
      return;
    }
    if (event.key === 'Enter' && showDropdown && activeStudentIndex >= 0 && filteredStudents[activeStudentIndex]) { event.preventDefault(); selectStudent(filteredStudents[activeStudentIndex]); }
  }

  const studentDuePaise = hydratedSelectedStudent?.dueAmount ?? 0;
  const { total, isAmountInvalid, studentDueMajor, targetReconciliationAmount, isPartialPayment, isFullPayment, isAdvancePayment, remainingDuePaise } = computeCollectionReconciliation({
    amount, lateFee, couponDiscount, studentDuePaise, cycleAmount: resolveCycleRate(monthsToRenew),
  });
  const isTxnIdMissing = mode !== 'cash' && !txnId.trim();
  const customMonthsError = isCustomDuration && (isNaN(Number(monthsToRenew)) || Number(monthsToRenew) < 1 || Number(monthsToRenew) > 36) ? 'Duration must be between 1 and 36 months' : undefined;
  const isFuturePaymentDate = Boolean(paymentDate && paymentDate > todayDateStr);
  const isSubmitDisabled = isSubmitting || !selectedStudent || isAmountInvalid || isTxnIdMissing || Boolean(customMonthsError) || isFuturePaymentDate;

  function resetForm() {
    setSelectedStudent(null); setSearch('');
    reset({ member: '', amount: '', mode: 'cash', txnId: '', couponCode: '', lateFee: '', monthsToRenew: '1', remark: '', feeCategory: 'seat_fee', collectionType: 'monthly', billingMonth: currentYearMonth, paymentDate: todayDateStr });
    setCouponDiscount(0); setCouponStatus('idle'); setAppliedCoupon(null); setCouponFeedback(null); setLateFeeOverride(false); setReceiptNumber(`REC-${Date.now().toString().slice(-6)}`);
  }

  useEffect(() => {
    if (!appliedCoupon) return;
    const baseRupees = Math.max(0, Number(amount) || 0);
    const nextDiscount =
      appliedCoupon.discountType === 'FLAT'
        ? Math.min(baseRupees > 0 ? baseRupees : appliedCoupon.discountValue, appliedCoupon.discountValue)
        : Math.round((baseRupees * appliedCoupon.discountValue) / 100);
    setCouponDiscount(Math.max(0, nextDiscount));
    setCouponFeedback(`Coupon ${appliedCoupon.code} applied (− ${formatCollectFeeInr(Math.max(0, nextDiscount))})`);
  }, [amount, appliedCoupon]);

  async function handleApplyCoupon() {
    const clean = couponCode.trim();
    if (!clean) return;
    setCouponStatus('applying');
    setCouponFeedback(null);
    const amountMinor = Math.max(0, toMinorUnits(Number(amount) || 0));
    const res = await validateCoupon(
      clean,
      selectedStudent ? String(selectedStudent.id) : undefined,
      amountMinor,
    );
    if (!res.ok) {
      setAppliedCoupon(null);
      setCouponDiscount(0);
      setCouponStatus('invalid');
      setCouponFeedback(res.message);
      toast.error(res.message, { id: 'manager-finance-collect-fee-coupon-invalid' });
      return;
    }
    const baseRupees = Math.max(0, Number(amount) || 0);
    const discountRupees = Math.round(res.coupon.discountMinor / 100);
    const clampedDiscount = baseRupees > 0 ? Math.min(baseRupees, discountRupees) : discountRupees;
    setDraftValue('couponCode', res.coupon.code);
    setAppliedCoupon(res.coupon);
    setCouponDiscount(clampedDiscount);
    setCouponStatus('applied');
    const appliedMsg = `Coupon ${res.coupon.code} applied (− ${formatCollectFeeInr(clampedDiscount)})`;
    setCouponFeedback(appliedMsg);
    toast.success(appliedMsg, { id: 'manager-finance-collect-fee-coupon-applied' });
  }

  const handleCollect = handleSubmit(async () => {
    if (isSubmitting || !selectedStudent) return;
    const studentName = hydratedSelectedStudent?.name || selectedStudent.name || 'Selected Student';
    const purposeName = activeCollectionOption.label;
    const confirmed = await confirm(`Confirm fee collection: Collect ${formatCollectFeeInr(total)} (${purposeName}) from ${studentName}? This will record the payment and verify receipt.`, tManagerUi('cancel') || 'Cancel', `${tManagerUi('collect_fee') || 'Collect Fee'} (${formatCollectFeeInr(total)})`);
    if (!confirmed) return;
    const baseAfterDiscount = Math.max(0, (Number(amount) || 0) - couponDiscount);
    const lateFeeNumeric = lateFee ? Number(lateFee) : 0;
    const result = await submitCollection({
      memberId: String(selectedStudent.id),
      amountMinor: toMinorUnits(baseAfterDiscount > 0 ? baseAfterDiscount : total),
      lateFeeMinor: lateFeeNumeric > 0 && baseAfterDiscount > 0 ? toMinorUnits(lateFeeNumeric) : undefined,
      couponId: appliedCoupon?.couponId,
      couponCode: appliedCoupon?.code,
      mode: mode === 'bank' ? 'BANK_TRANSFER' : mode.toUpperCase(),
      txnId: txnId.trim() || undefined,
      receivedBy: collectedBy || undefined,
      remark: remark?.trim() || undefined,
    });
    if (!result) return;
    const issuedReceiptNumber = result.receiptNumber || receiptNumber;
    setReceiptNumber(issuedReceiptNumber);
    toast.success(`${tManagerUi('collect_fee')}: ${formatCollectFeeInr(total)} (${purposeName}) for ${studentName} recorded successfully!`, { id: 'manager-finance-collect-fee-success' });
    const activeLineItems = compositeEnabled ? compositeItems.filter((i) => i.enabled).map((i) => ({ id: i.id, label: i.label, amount: i.amount })) : [{ id: 'primary', label: activeCollectionOption.label, amount: total }];
    setLastPaidReceipt({ receiptNumber: issuedReceiptNumber, studentName, smartId: hydratedSelectedStudent?.smartId || selectedStudent.smartId || '', phone: hydratedSelectedStudent?.phone || selectedStudent.phone || '', totalAmount: total, paymentMode: mode, txnId, billingPeriod: billingCycleInfo.coverageLabel, lineItems: activeLineItems });
    setIsPostPaymentModalOpen(true);
  });

  const handleClickCollect = () => {
    if (isSubmitting) return;
    if (!selectedStudent) {
      setStudentValidationError(true);
      toast.error('Please search and select a student first.', { id: 'manager-finance-collect-fee-student-req' });
      const studentInput = document.getElementById('manager-collect-fee-student-search');
      if (studentInput) scrollAndFocusElement(studentInput);
      return;
    }
    if (isFuturePaymentDate) {
      toast.error('Payment date cannot be in the future.', { id: 'manager-finance-collect-fee-date-req' });
      const dateInput = document.getElementById('manager-collect-fee-payment-date');
      if (dateInput) scrollAndFocusElement(dateInput);
      return;
    }
    if (isAmountInvalid) {
      toast.error('Please enter a valid payment amount greater than zero.', { id: 'manager-finance-collect-fee-amount-req' });
      const amountInput = document.getElementById('rbg4-managerfinancecollectfeepage-137');
      if (amountInput) scrollAndFocusElement(amountInput);
      return;
    }
    if (isTxnIdMissing) {
      toast.error(`Transaction reference is mandatory for ${mode.toUpperCase()} payments.`, { id: 'manager-finance-collect-fee-txnid-req' });
      const txnInput = document.getElementById('rbg4-managerfinancecollectfeepage-155');
      if (txnInput) scrollAndFocusElement(txnInput);
      return;
    }
    if (customMonthsError) {
      toast.error(customMonthsError, { id: 'manager-finance-collect-fee-months-req' });
      return;
    }
    void handleCollect();
  };

  if (isLoading && liveStudents.length === 0) {
    return <ManagerFinanceCollectFeeLoadingState />;
  }

  return (
    <>
      {unsavedConfirmDialog}
      <div className="space-y-6" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
        <ManagerFinanceCollectFeeHeader title={tManagerUi('collect_fee') || 'Collect Fee'} />
        {lookupError && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger">
            <span>{lookupError}</span>
            <button
              type="button"
              onClick={() => void refetch()}
              className="px-3 py-1 rounded-lg border border-danger bg-card text-danger font-semibold text-xs hover:bg-danger hover:text-white cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 fin-collect-fee-grid">
          <div className="lg:col-span-3 space-y-4">
            <div className="fin-card p-6 space-y-3">
              <label className="fin-section-label" htmlFor="manager-collect-fee-student-search">{tManagerUi('student')} <span className="fin-text-danger">*</span></label>
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 fin-icon-muted" />
                <input maxLength={100} id="manager-collect-fee-student-search" className={`fin-input fin-input--pl9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring${studentValidationError && !selectedStudent ? ' border-danger ring-1 ring-danger/30' : ''}`}
                  placeholder={tManagerUi('search_by_name_or_smart_id')} value={search} role="combobox" aria-autocomplete="list" aria-haspopup="listbox"
                  aria-expanded={showDropdown && !selectedStudent} aria-controls={showDropdown && !selectedStudent && filteredStudents.length > 0 ? 'manager-collect-fee-student-options' : undefined}
                  aria-activedescendant={activeStudentIndex >= 0 && filteredStudents[activeStudentIndex] ? `manager-collect-fee-student-option-${filteredStudents[activeStudentIndex].id}` : undefined}
                  aria-invalid={studentValidationError && !selectedStudent}
                  aria-describedby={studentValidationError && !selectedStudent ? 'manager-collect-fee-student-error' : undefined}
                  onKeyDown={handleStudentSearchKeyDown} onFocus={() => setShowDropdown(true)} onBlur={() => { if (blurTimerRef.current !== null) window.clearTimeout(blurTimerRef.current); blurTimerRef.current = window.setTimeout(() => { setShowDropdown(false); blurTimerRef.current = null; }, 200); }}
                  onChange={(e) => { setSearch(e.target.value); setSelectedStudent(null); setStudentValidationError(false); setActiveStudentIndex(-1); setValue('member', '', { shouldDirty: true, shouldValidate: true }); setShowDropdown(true); }}
                />
                <input type="hidden" {...register('member')} value={selectedStudent ? String(selectedStudent.id) : ''} readOnly />
              </div>
              {studentValidationError && !selectedStudent && (
                <p id="manager-collect-fee-student-error" className="fin-input-hint fin-text-danger flex items-center gap-1.5 text-xs mt-1" role="alert">
                  <AlertTriangle size={13} className="shrink-0" />
                  <span>Please select a student from the dropdown before collecting fee.</span>
                </p>
              )}
              {Boolean(search.trim() && !selectedStudent) && <p className="fin-input-hint fin-text-warning flex items-center gap-1.5 text-xs mt-1" role="alert"><AlertTriangle size={13} className="shrink-0" /><span>Student not selected. Please click an option from the search results below to select.</span></p>}
              {showDropdown && !selectedStudent && (filteredStudents.length === 0 ? (
                <ManagerFinanceCollectFeeEmptyState className="fin-table-empty-cell">{tManagerUi('no_students_found')}</ManagerFinanceCollectFeeEmptyState>
              ) : (
                <div id="manager-collect-fee-student-options" className="fin-dropdown-list" role="listbox" aria-label={tManagerUi('student')}>
                  {filteredStudents.map((s, index) => (
                    <div id={`manager-collect-fee-student-option-${s.id}`} key={s.id} role="option" aria-selected={activeStudentIndex === index} className={`fin-dropdown-item${activeStudentIndex === index ? ' is-active' : ''}`} onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActiveStudentIndex(index)} onClick={() => selectStudent(s)}>
                      <div><div className="font-medium">{s.name}</div><div className="fin-cell-subtext">{s.smartId} · {s.plan} {tManagerUi('valid_till')} {s.validUpto}</div></div>
                      <span className={`fin-badge ${s.status === 'active' ? 'fin-badge--success' : s.status === 'suspended' ? 'fin-badge--danger' : 'fin-badge--warning'}`}>{tManagerUi(s.status)}</span>
                    </div>
                  ))}
                </div>
              ))}
              <ManagerFinanceCollectFeeStudentInfo selectedStudent={hydratedSelectedStudent} dueAmountText={`${tManagerUi('due_amount')} `} formatCurrency={formatCurrency} onSelectCollectionType={(type) => applyCollectionType(type)} activeCollectionType={collectionType as ManagerFinanceCollectionType} />
            </div>

            <ManagerFinanceCollectFeeCollectionTypeCard
              selectedStudent={hydratedSelectedStudent} collectionType={(collectionType || 'monthly') as ManagerFinanceCollectionType} monthsToRenew={monthsToRenew} amount={amount}
              studentDueMajor={studentDueMajor} studentDuePaise={studentDuePaise} targetReconciliationAmount={targetReconciliationAmount} isCustomDuration={isCustomDuration}
              billingMonth={billingMonth || currentYearMonth} availableMonths={availableMonths} coverageLabel={billingCycleInfo.coverageLabel} nextDueDateFormatted={billingCycleInfo.nextDueDateFormatted}
              customMonthsError={customMonthsError} monthlyRate={liveMonthlyRate} formatCurrency={formatCurrency} onApplyCollectionType={(type) => applyCollectionType(type)} onToggleCustomDuration={setIsCustomDuration}
              onDurationChange={(d) => { setDraftValue('monthsToRenew', d); if ((collectionType || 'monthly') === 'monthly') setDraftValue('amount', String(resolveCycleRate(d))); }}
              onSetAmount={(val) => setDraftValue('amount', val)} onSetBillingMonth={(val) => setDraftValue('billingMonth', val)}
              labels={{ monthPayingForCycle: tManagerUi('months_paying_for_cycle'), label1Month: tManagerUi('label_1_month'), label3MonthsQuarterly: tManagerUi('label_3_months_quarterly'), label6MonthsHalfYearly: tManagerUi('label_6_months_half_yearly'), label12MonthsAnnual: tManagerUi('label_12_months_annual') }}
            />

            <ManagerFinanceCollectFeeCompositeCard
              compositeEnabled={compositeEnabled} compositeItems={compositeItems}
              onToggleEnabled={(checked) => { setCompositeEnabled(checked); setDraftValue('amount', String(checked ? compositeItems.filter((i) => i.enabled).reduce((a, c) => a + c.amount, 0) : STANDARD_CYCLE_AMOUNTS[monthsToRenew] || 1200)); }}
              onToggleItem={(id) => setCompositeItems((prev) => { const next = prev.map((i) => i.id === id ? { ...i, enabled: !i.enabled } : i); setDraftValue('amount', String(next.filter((i) => i.enabled).reduce((s, i) => s + i.amount, 0))); return next; })}
              onUpdateAmount={(id, amt) => setCompositeItems((prev) => { const next = prev.map((i) => i.id === id ? { ...i, amount: amt } : i); setDraftValue('amount', String(next.filter((i) => i.enabled).reduce((s, i) => s + i.amount, 0))); return next; })}
            />

            <ManagerFinanceCollectFeePaymentDetailsCard
              activeCollectionLabel={activeCollectionOption.label} mode={mode} modeLabels={modeLabels} paymentDate={paymentDate} todayDateStr={todayDateStr} isFuturePaymentDate={isFuturePaymentDate}
              amount={amount} isAmountInvalid={isAmountInvalid} amountError={formState.errors.amount ? tManagerUi(formState.errors.amount.message ?? 'enter_valid_amount') : undefined}
              selectedStudent={hydratedSelectedStudent} studentDueMajor={studentDueMajor} studentDuePaise={studentDuePaise} targetReconciliationAmount={targetReconciliationAmount}
              total={total} isPartialPayment={isPartialPayment} isFullPayment={isFullPayment} isAdvancePayment={isAdvancePayment} remainingDuePaise={remainingDuePaise}
              collectionType={(collectionType || 'monthly') as ManagerFinanceCollectionType} txnId={txnId} isTxnIdMissing={isTxnIdMissing}
              txnIdError={formState.errors.txnId || isTxnIdMissing ? tManagerUi(formState.errors.txnId?.message ?? 'transaction_reference_required') : undefined}
              isSubmitted={formState.isSubmitted} collectedBy={collectedBy} couponCode={couponCode} couponStatus={couponStatus} couponFeedback={couponFeedback} lateFee={lateFee} lateFeeOverride={lateFeeOverride} remark={remark}
              isSubmitting={isSubmitting} isSubmitDisabled={isSubmitDisabled} formatCurrency={formatCurrency} toMinorUnits={toMinorUnits}
              onPaymentDateChange={(v) => setDraftValue('paymentDate', v)} onAmountChange={(v) => setDraftValue('amount', v)} onTxnIdChange={(v) => setDraftValue('txnId', v)} onCollectedByChange={setCollectedBy}
              onCouponCodeChange={(val) => { setDraftValue('couponCode', val); setCouponStatus('idle'); setCouponDiscount(0); setAppliedCoupon(null); setCouponFeedback(null); }}
              onApplyCoupon={() => { void handleApplyCoupon(); }}
              onClearCoupon={() => { setDraftValue('couponCode', ''); setCouponStatus('idle'); setCouponDiscount(0); setAppliedCoupon(null); setCouponFeedback(null); }}
              onLateFeeChange={(val) => setDraftValue('lateFee', val)} onLateFeeOverrideChange={setLateFeeOverride} onRemarkChange={(val) => setDraftValue('remark', val)} onCollect={handleClickCollect}
            >
              <div>
                <p className="fin-label" id="manager-collect-fee-payment-mode-label">{tManagerUi('payment_mode_23b35c')} <span className="fin-text-danger">*</span></p>
                <div className="flex gap-2 mt-1 flex-wrap" role="group" aria-labelledby="manager-collect-fee-payment-mode-label">
                  {MANAGER_FINANCE_COLLECT_FEE_MODES.map((m) => (
                    <button type="button" key={m} aria-pressed={mode === m} onClick={() => setDraftValue('mode', m)} className={`fin-badge cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 ${mode === m ? 'fin-badge--info' : 'fin-badge--neutral'}`}>{modeLabels[m]}</button>
                  ))}
                </div>
              </div>
            </ManagerFinanceCollectFeePaymentDetailsCard>
          </div>
          <ManagerFinanceCollectFeeReceiptPreview
            selectedStudent={hydratedSelectedStudent} mode={mode} modeLabels={modeLabels} amount={amount} total={total} collectedBy={collectedBy}
            feeCategory={activeCategory.name} collectionTypeLabel={activeCollectionOption.label}
            billingMonth={collectionType === 'monthly' || collectionType === 'locker' ? billingCycleInfo.billingMonth : undefined}
            billingPeriod={collectionType === 'monthly' || collectionType === 'locker' ? billingCycleInfo.coverageLabel : collectionType === 'dues' ? 'Outstanding Dues Clearance' : collectionType === 'fine' ? 'Late Penalty Clearance' : 'Partial Payment'}
            nextDueDate={collectionType === 'monthly' || collectionType === 'locker' ? billingCycleInfo.nextDueDateFormatted : undefined}
            balanceRemaining={remainingDuePaise} paymentDate={paymentDate} txnId={txnId} isSubmitting={isSubmitting} isCollectAvailable={true}
            receiptNumber={receiptNumber} lineItems={compositeEnabled ? compositeItems.filter((i) => i.enabled) : undefined} onCollect={handleCollect} onCancel={resetForm}
          />
        </div>
      </div>
      <ManagerFinanceCollectFeePostPaymentModal
        isOpen={isPostPaymentModalOpen} onClose={() => { setIsPostPaymentModalOpen(false); resetForm(); }}
        receiptNumber={lastPaidReceipt?.receiptNumber || receiptNumber} studentName={lastPaidReceipt?.studentName || ''}
        smartId={lastPaidReceipt?.smartId || ''} phone={lastPaidReceipt?.phone || ''} totalAmount={lastPaidReceipt?.totalAmount || 0}
        paymentMode={lastPaidReceipt?.paymentMode || 'cash'} txnId={lastPaidReceipt?.txnId} billingPeriod={lastPaidReceipt?.billingPeriod} lineItems={lastPaidReceipt?.lineItems}
      />
    </>
  );
}

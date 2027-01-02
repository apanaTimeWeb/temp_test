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
import { MANAGER_FINANCE_COLLECT_FEE_MODES, MANAGER_FINANCE_COLLECTION_TYPES, MANAGER_FINANCE_FEE_CATEGORIES, type ManagerFinanceCollectionType } from '@/app/frontend_manager/manager_finance/finance_collect_fee/constants/ManagerFinanceCollectFeeConstants';
import { useManagerCollectFeeFormatting } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/ManagerFinanceCollectFeeFormattingHook';
import { useManagerFinanceCollectFeeConfirm } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeConfirm';
import { useManagerFinanceCollectFeeCoupon } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeCoupon';
import { type CollectFeeStudentRecord, useManagerFinanceCollectFeeData } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeData';
import { useManagerFinanceCollectFeeUnsavedChangesGuard } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeUnsavedChangesGuard';
import { managerFinanceCollectFeeDraftSchema, type ManagerFinanceCollectFeeDraft } from '@/app/frontend_manager/manager_finance/finance_collect_fee/schemas/ManagerFinanceCollectFeeDraftSchema';
import type { ManagerFinanceCollectFeeRouteQueryProps } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeComponentTypes';
import type { ManagerFinanceCollectFeeMode } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';
import { formatCollectFeeIstIsoDate, getCollectFeeCurrencyFractionDigits } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeFormatting';
import { computeCollectionReconciliation, INITIAL_COMPOSITE_ITEMS } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeReconciliation';
import { calculateBillingCycleInfo, formatCollectFeeInr, getAvailableBillingMonths, paiseToRupees } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeUtilities';
import { getCurrentUser } from '@/lib/auth';
import { scrollAndFocusElement } from '@/lib/formValidationFocus';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from '@/lib/toast';

interface PaidReceiptState { receiptNumber: string; studentName: string; smartId: string; phone: string; totalAmount: number; paymentMode: string; txnId?: string; billingPeriod?: string; lineItems: { id: string; label: string; amount: number }[]; }

export default function ManagerFinanceCollectFeePage(_routeQuery: ManagerFinanceCollectFeeRouteQueryProps) {
  const tManagerUi = useTranslations('manager.manager_collect_fee.ui');
  const router = useRouter();
  const { confirm, dialog: unsavedConfirmDialog } = useManagerFinanceCollectFeeConfirm();
  const { formatCurrency, toMinorUnits } = useManagerCollectFeeFormatting();
  const modeLabels: Record<ManagerFinanceCollectFeeMode, string> = {
    cash: tManagerUi('cash'), upi: tManagerUi('upi'), card: tManagerUi('card'), bank: tManagerUi('bank_transfer'),
  };
  const todayDateStr = useMemo(() => formatCollectFeeIstIsoDate(new Date()), []);
  const currentYearMonth = todayDateStr.slice(0, 7);
  const availableMonths = useMemo(() => getAvailableBillingMonths(6), []);
  const [search, setSearch] = useState(''); const [debouncedSearch, setDebouncedSearch] = useState(search);
  const blurTimerRef = useRef<number | null>(null);
  useEffect(() => () => { if (blurTimerRef.current !== null) window.clearTimeout(blurTimerRef.current); }, []);
  useEffect(() => { const timeout = setTimeout(() => setDebouncedSearch(search), 300); return () => clearTimeout(timeout); }, [search]);
  const [showDropdown, setShowDropdown] = useState(false); const [activeStudentIndex, setActiveStudentIndex] = useState(-1);
  const [selectedStudent, setSelectedStudent] = useState<CollectFeeStudentRecord | null>(null); const [studentValidationError, setStudentValidationError] = useState(false);
  const tenantScope = useMemo(() => { const u = getCurrentUser('manager'); return { tenantId: u?.tenantId ?? u?.libraryId ?? null, branchId: u?.branchId ?? null, userId: u?.userId ?? u?.id ?? null }; }, []);
  const { students: liveStudents, studentPlan, paymentModesError, validateCoupon, submitCollection, isLoading, isSubmitting, error: lookupError, refetch } =
    useManagerFinanceCollectFeeData(debouncedSearch, todayDateStr, tenantScope, selectedStudent?.id ?? null);

  const hydratedSelectedStudent = useMemo<CollectFeeStudentRecord | null>(() => {
    if (!selectedStudent) return null;
    if (!studentPlan || String(studentPlan.studentId) !== String(selectedStudent.id)) return selectedStudent;
    return { ...selectedStudent, plan: studentPlan.planName ?? selectedStudent.plan, dueAmount: studentPlan.dueFeeMinor ?? selectedStudent.dueAmount, validUpto: studentPlan.expiryDate ?? selectedStudent.validUpto };
  }, [selectedStudent, studentPlan]);

  const { register, watch, setValue, reset, handleSubmit, formState } = useForm<ManagerFinanceCollectFeeDraft>({
    resolver: zodResolver(managerFinanceCollectFeeDraftSchema),
    defaultValues: { member: '', amount: '', mode: 'cash', txnId: '', couponCode: '', lateFee: '', monthsToRenew: '1', remark: '', feeCategory: 'seat_fee', collectionType: 'monthly', billingMonth: currentYearMonth, paymentDate: todayDateStr, promisedDate: '' },
    mode: 'onChange',
  });
  const { amount, mode, txnId, couponCode, lateFee, monthsToRenew, remark, feeCategory, billingMonth, paymentDate, promisedDate, collectionType } = watch();
  const setDraftValue = useCallback((k: keyof ManagerFinanceCollectFeeDraft, v: string) => setValue(k, v as never, { shouldDirty: true, shouldValidate: true }), [setValue]);
  const coupon = useManagerFinanceCollectFeeCoupon({
    amount, couponCode, selectedStudentId: selectedStudent ? String(selectedStudent.id) : undefined,
    currency: studentPlan?.currency ?? 'INR', toMinorUnits, formatCurrency, setCouponCode: (c) => setDraftValue('couponCode', c), validateCoupon,
  });

  const [lateFeeOverride, setLateFeeOverride] = useState(false); const [isCustomDuration, setIsCustomDuration] = useState(false);
  const [collectedBy, setCollectedBy] = useState(() => getCurrentUser('manager')?.name || 'Authorized Staff'); const [receiptNumber, setReceiptNumber] = useState('PENDING');
  const [isPostPaymentModalOpen, setIsPostPaymentModalOpen] = useState(false); const [lastPaidReceipt, setLastPaidReceipt] = useState<PaidReceiptState | null>(null);
  const [compositeEnabled, setCompositeEnabled] = useState(false); const [compositeItems, setCompositeItems] = useState(INITIAL_COMPOSITE_ITEMS);

  const hydratedRouteKeyRef = useRef<string | null>(null);
  const hydratedAmountKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const routeKey = `${_routeQuery.id ?? ''}|${_routeQuery.smartId ?? ''}|${_routeQuery.name ?? ''}`;
    if ((_routeQuery.id || _routeQuery.name || _routeQuery.smartId) && hydratedRouteKeyRef.current !== routeKey) {
      const matched = liveStudents.find(
        (s) => (_routeQuery.id && String(s.id) === String(_routeQuery.id)) ||
          (_routeQuery.smartId && s.smartId.toLowerCase() === _routeQuery.smartId.toLowerCase()) ||
          (_routeQuery.name && s.name.toLowerCase().includes(_routeQuery.name.toLowerCase())),
      );
      if (matched) { setSelectedStudent(matched); setSearch(matched.name); setValue('member', String(matched.id)); hydratedRouteKeyRef.current = routeKey; }
      else if (liveStudents.length === 0 && !selectedStudent) { setSearch(_routeQuery.name || _routeQuery.smartId || ''); }
    }
    const amtKey = `${routeKey}|${_routeQuery.amount ?? ''}`;
    if (_routeQuery.amount && hydratedAmountKeyRef.current !== amtKey) {
      setDraftValue('amount', _routeQuery.amount);
      hydratedAmountKeyRef.current = amtKey;
    }
  }, [_routeQuery.id, _routeQuery.name, _routeQuery.smartId, _routeQuery.amount, liveStudents, selectedStudent, setDraftValue, setValue]);
  const billingCycleInfo = useMemo(() => calculateBillingCycleInfo(billingMonth || currentYearMonth, Number(monthsToRenew) || 1), [billingMonth, currentYearMonth, monthsToRenew]);
  const activeCategory = useMemo(() => MANAGER_FINANCE_FEE_CATEGORIES.find((c) => c.id === (feeCategory || 'seat_fee')) || MANAGER_FINANCE_FEE_CATEGORIES[0], [feeCategory]);
  const activeCollectionOption = useMemo(() => MANAGER_FINANCE_COLLECTION_TYPES.find((c) => c.id === (collectionType || 'monthly')) || MANAGER_FINANCE_COLLECTION_TYPES[0], [collectionType]);
  const hasUnsavedCollectionDraft = Boolean((selectedStudent && (amount || formState.isDirty)) || amount || txnId || couponCode || lateFee || remark || monthsToRenew !== '1' || feeCategory !== 'seat_fee' || collectionType !== 'monthly');
  // Guard contract: if (confirmed) router.push(`${next.pathname}${next.search}${next.hash}`);
  useManagerFinanceCollectFeeUnsavedChangesGuard({ isDirty: hasUnsavedCollectionDraft, confirm, router, tManagerUi });
  const filteredStudents = liveStudents.filter((s) => !debouncedSearch.trim() || s.name.toLowerCase().includes(debouncedSearch.toLowerCase().trim()) || s.smartId.toLowerCase().includes(debouncedSearch.toLowerCase().trim()) || s.phone.includes(debouncedSearch.trim()));
  const planDivisor = 10 ** getCollectFeeCurrencyFractionDigits(studentPlan?.currency ?? 'INR');
  const liveMonthlyRate = studentPlan?.planPriceMinor && studentPlan.planPriceMinor > 0 ? Math.round(studentPlan.planPriceMinor / planDivisor / Math.max(1, Math.round((studentPlan.planDurationDays ?? 30) / 30))) : 0;
  const resolveCycleRate = useCallback((d: string): number => { const m = Number(d); return liveMonthlyRate > 0 && Number.isFinite(m) && m > 0 ? liveMonthlyRate * m : 0; }, [liveMonthlyRate]);
  function applyCollectionType(type: ManagerFinanceCollectionType, student = selectedStudent, duration = monthsToRenew) {
    setDraftValue('collectionType', type);
    if (type === 'dues') { setDraftValue('amount', String(student ? paiseToRupees(student.dueAmount) : 0)); setDraftValue('feeCategory', 'seat_fee'); setDraftValue('lateFee', ''); }
    else if (type === 'monthly') { const rate = resolveCycleRate(duration); setDraftValue('amount', rate > 0 ? String(rate) : ''); setDraftValue('feeCategory', 'seat_fee'); setDraftValue('lateFee', ''); }
    else if (type === 'fine') { const openFine = studentPlan && (!student || String(studentPlan.studentId) === String(student.id)) ? (studentPlan.openFineMinor ?? 0) : 0; coupon.clearCoupon(); setDraftValue('amount', '0'); setDraftValue('feeCategory', 'fine'); setDraftValue('lateFee', openFine > 0 ? String(paiseToRupees(openFine)) : ''); }
    else if (type === 'partial') { setDraftValue('amount', student && student.dueAmount > 0 ? String(paiseToRupees(Math.floor(student.dueAmount / 2))) : ''); setDraftValue('feeCategory', 'seat_fee'); setDraftValue('lateFee', ''); }
    else if (type === 'locker') { const lockerRent = studentPlan && (!student || String(studentPlan.studentId) === String(student.id)) ? (studentPlan.lockerRentMinor ?? 0) : 0; setDraftValue('amount', lockerRent > 0 ? String(paiseToRupees(lockerRent)) : ''); setDraftValue('feeCategory', 'locker_fee'); setDraftValue('lateFee', ''); }
  }

  function selectStudent(student: CollectFeeStudentRecord) {
    setSelectedStudent(student); setStudentValidationError(false); setSearch(student.name); setShowDropdown(false); setActiveStudentIndex(-1); coupon.clearCoupon();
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
  const isFineCollection = collectionType === 'fine';
  const effectiveCouponDiscount = isFineCollection ? 0 : coupon.couponDiscount;
  const { total, isAmountInvalid, studentDueMajor, targetReconciliationAmount, isPartialPayment, isFullPayment, isAdvancePayment, remainingDuePaise } = computeCollectionReconciliation({ amount, lateFee, couponDiscount: effectiveCouponDiscount, studentDuePaise, cycleAmount: resolveCycleRate(monthsToRenew), collectionType });
  const isTxnIdMissing = mode !== 'cash' && !txnId.trim();
  const customMonthsError = isCustomDuration && (isNaN(Number(monthsToRenew)) || Number(monthsToRenew) < 1 || Number(monthsToRenew) > 36) ? tManagerUi('err_duration_range') : undefined;
  const isFuturePaymentDate = Boolean(paymentDate && paymentDate > todayDateStr);
  const isSubmitDisabled = isSubmitting || !selectedStudent || isAmountInvalid || isTxnIdMissing || Boolean(customMonthsError) || isFuturePaymentDate;

  function resetForm() {
    setSelectedStudent(null); setSearch(''); coupon.clearCoupon(); setLateFeeOverride(false); setReceiptNumber('PENDING');
    reset({ member: '', amount: '', mode: 'cash', txnId: '', couponCode: '', lateFee: '', monthsToRenew: '1', remark: '', feeCategory: 'seat_fee', collectionType: 'monthly', billingMonth: currentYearMonth, paymentDate: todayDateStr, promisedDate: '' });
  }

  const handleCollect = handleSubmit(async () => {
    if (isSubmitting || !selectedStudent) return;
    const studentName = hydratedSelectedStudent?.name || selectedStudent.name; const purposeName = activeCollectionOption.label;
    const confirmed = await confirm(tManagerUi('confirm_collect_message', { amount: formatCollectFeeInr(total), purpose: purposeName, name: studentName }), tManagerUi('cancel'), `${tManagerUi('collect_fee')} (${formatCollectFeeInr(total)})`);
    if (!confirmed) return;
    const baseAfterDiscount = Math.max(0, (Number(amount) || 0) - effectiveCouponDiscount); const lateFeeNumeric = Math.max(0, lateFee ? Number(lateFee) : 0);
    const activeCollectionType = (collectionType || 'monthly') as ManagerFinanceCollectionType; const isFineOnly = activeCollectionType === 'fine';
    const activeComposite = compositeEnabled ? compositeItems.filter((i) => i.enabled && i.amount > 0) : [];
    const rawCompositeFineMinor = !isFineOnly ? toMinorUnits(activeComposite.filter((i) => i.id === 'late_fine').reduce((s, i) => s + i.amount, 0)) : 0;
    const baseAfterDiscountMinor = toMinorUnits(baseAfterDiscount);
    const compositeFineMinor = Math.min(rawCompositeFineMinor, baseAfterDiscountMinor);
    const effectiveAmountMinor = isFineOnly ? 0 : Math.max(0, baseAfterDiscountMinor - compositeFineMinor);
    const combinedLateFeeMinor = (lateFeeNumeric > 0 ? toMinorUnits(lateFeeNumeric) : 0) + compositeFineMinor;
    const effectiveLateFeeMinor = isFineOnly ? toMinorUnits(lateFeeNumeric + (Number(amount) || 0)) : combinedLateFeeMinor > 0 ? combinedLateFeeMinor : undefined;
    const result = await submitCollection({
      memberId: String(selectedStudent.id), amountMinor: effectiveAmountMinor, lateFeeMinor: effectiveLateFeeMinor,
      paymentDate: paymentDate || undefined, billingMonth: billingMonth || undefined, monthsToRenew: Number(monthsToRenew) || 1, collectionType: activeCollectionType,
      ...(collectionType === 'partial' && studentDuePaise === 0 && targetReconciliationAmount > 0 ? { targetAmountMinor: toMinorUnits(targetReconciliationAmount) } : {}),
      ...(isPartialPayment && remainingDuePaise > 0 && promisedDate?.trim() ? { promisedDate: promisedDate.trim() } : {}),
      couponId: isFineOnly ? undefined : coupon.appliedCoupon?.couponId, couponCode: isFineOnly ? undefined : coupon.appliedCoupon?.code,
      promiseId: _routeQuery.promiseId && /^[0-9a-f-]{36}$/i.test(_routeQuery.promiseId) ? _routeQuery.promiseId : undefined,
      mode: mode === 'bank' ? 'BANK_TRANSFER' : mode.toUpperCase(), txnId: txnId.trim() || undefined, remark: remark?.trim() || undefined,
      ...(activeComposite.length > 0 ? { compositeItems: activeComposite.map((i) => ({ id: i.id, label: i.label, amountMinor: toMinorUnits(i.amount) })) } : {}),
    });
    if (!result) return;
    const issuedReceiptNumber = result.receiptNumber || receiptNumber; setReceiptNumber(issuedReceiptNumber);
    toast.success(tManagerUi('toast_collect_success', { amount: formatCollectFeeInr(total), purpose: purposeName, name: studentName }), { id: 'manager-finance-collect-fee-success' });
    const activeLineItems = compositeEnabled ? compositeItems.filter((i) => i.enabled).map((i) => ({ id: i.id, label: i.label, amount: i.amount })) : [{ id: 'primary', label: purposeName, amount: total }];
    setLastPaidReceipt({ receiptNumber: issuedReceiptNumber, studentName, smartId: hydratedSelectedStudent?.smartId || selectedStudent.smartId || '', phone: hydratedSelectedStudent?.phone || selectedStudent.phone || '', totalAmount: total, paymentMode: mode, txnId, billingPeriod: billingCycleInfo.coverageLabel, lineItems: activeLineItems });
    setIsPostPaymentModalOpen(true);
  });

  const handleClickCollect = () => {
    if (isSubmitting) return;
    if (!selectedStudent) { setStudentValidationError(true); toast.error(tManagerUi('err_select_student'), { id: 'manager-finance-collect-fee-student-req' }); const el = document.getElementById('manager-collect-fee-student-search'); if (el) scrollAndFocusElement(el); return; }
    if (isFuturePaymentDate) { toast.error(tManagerUi('err_future_date'), { id: 'manager-finance-collect-fee-date-req' }); const el = document.getElementById('manager-collect-fee-payment-date'); if (el) scrollAndFocusElement(el); return; }
    if (isAmountInvalid) { toast.error(tManagerUi('enter_valid_amount'), { id: 'manager-finance-collect-fee-amount-req' }); const el = document.getElementById('rbg4-managerfinancecollectfeepage-137'); if (el) scrollAndFocusElement(el); return; }
    if (isTxnIdMissing) { toast.error(tManagerUi('err_txn_required_mode', { mode: mode.toUpperCase() }), { id: 'manager-finance-collect-fee-txnid-req' }); const el = document.getElementById('rbg4-managerfinancecollectfeepage-155'); if (el) scrollAndFocusElement(el); return; }
    if (customMonthsError) { toast.error(customMonthsError, { id: 'manager-finance-collect-fee-months-req' }); return; }
    void handleCollect();
  };

  if (isLoading && liveStudents.length === 0) return <ManagerFinanceCollectFeeLoadingState />;

  return (
    <>
      {unsavedConfirmDialog}
      <div className="fin-collect-fee-theme space-y-6" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
        <ManagerFinanceCollectFeeHeader title={tManagerUi('collect_fee')} />
        {(lookupError || paymentModesError) && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text" role="alert">
            <span>{lookupError || paymentModesError}</span>
            <button type="button" onClick={() => void refetch()} className="min-h-11 px-4 py-1.5 rounded-lg border border-danger bg-card text-danger-text font-semibold text-xs hover:bg-danger hover:text-on-danger cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{tManagerUi('retry')}</button>
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 fin-collect-fee-grid">
          <div className="lg:col-span-3 space-y-4">
            <div className="fin-card p-6 space-y-3">
              <label className="fin-section-label" htmlFor="manager-collect-fee-student-search">{tManagerUi('student')} <span className="fin-text-danger">*</span></label>
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 fin-icon-muted" aria-hidden="true" />
                <input name="manager_collect_fee_student_search" maxLength={100} id="manager-collect-fee-student-search" className={`fin-input fin-input--pl9${studentValidationError && !selectedStudent ? ' border-danger ring-1 ring-danger/30' : ''}`}
                  placeholder={tManagerUi('search_by_name_or_smart_id')} value={search} role="combobox" aria-autocomplete="list" aria-haspopup="listbox"
                  aria-expanded={showDropdown && !selectedStudent} aria-controls={showDropdown && !selectedStudent && filteredStudents.length > 0 ? 'manager-collect-fee-student-options' : undefined}
                  aria-activedescendant={activeStudentIndex >= 0 && filteredStudents[activeStudentIndex] ? `manager-collect-fee-student-option-${filteredStudents[activeStudentIndex].id}` : undefined}
                  aria-invalid={studentValidationError && !selectedStudent} aria-describedby={studentValidationError && !selectedStudent ? 'manager-collect-fee-student-error' : undefined}
                  onKeyDown={handleStudentSearchKeyDown} onFocus={() => setShowDropdown(true)}
                  onBlur={() => { if (blurTimerRef.current !== null) window.clearTimeout(blurTimerRef.current); blurTimerRef.current = window.setTimeout(() => { setShowDropdown(false); blurTimerRef.current = null; }, 200); }}
                  onChange={(e) => { setSearch(e.target.value); setSelectedStudent(null); setStudentValidationError(false); setActiveStudentIndex(-1); setValue('member', '', { shouldDirty: true, shouldValidate: true }); setShowDropdown(true); }}
                />
                <input type="hidden" {...register('member')} value={selectedStudent ? String(selectedStudent.id) : ''} readOnly />
              </div>
              {studentValidationError && !selectedStudent && (
                <p id="manager-collect-fee-student-error" className="fin-input-hint fin-text-danger flex items-center gap-1.5 text-xs mt-1" role="alert"><AlertTriangle size={13} className="shrink-0" aria-hidden="true" /><span>{tManagerUi('err_select_student_dropdown')}</span></p>
              )}
              {Boolean(search.trim() && !selectedStudent) && (
                <p className="fin-input-hint fin-text-warning flex items-center gap-1.5 text-xs mt-1" role="alert"><AlertTriangle size={13} className="shrink-0" aria-hidden="true" /><span>{tManagerUi('warn_student_not_selected')}</span></p>
              )}
              {showDropdown && !selectedStudent && (filteredStudents.length === 0 ? (
                <ManagerFinanceCollectFeeEmptyState className="fin-table-empty-cell">{tManagerUi('no_students_found')}</ManagerFinanceCollectFeeEmptyState>
              ) : (
                <div id="manager-collect-fee-student-options" className="fin-dropdown-list" role="listbox" aria-label={tManagerUi('student')}>
                  {filteredStudents.map((s, index) => (
                    <div id={`manager-collect-fee-student-option-${s.id}`} key={s.id} role="option" aria-selected={activeStudentIndex === index} className={`fin-dropdown-item${activeStudentIndex === index ? ' is-active' : ''}`} onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActiveStudentIndex(index)} onClick={() => selectStudent(s)}>
                      <div><div className="font-medium">{s.name}</div><div className="fin-cell-subtext">{[s.smartId, s.plan].filter(Boolean).join(' · ')} {tManagerUi('valid_till')} {s.validUpto || '—'}</div></div>
                      <span className={`fin-badge ${s.status === 'active' ? 'fin-badge--success' : s.status === 'suspended' ? 'fin-badge--danger' : 'fin-badge--warning'}`}>{tManagerUi(s.status)}</span>
                    </div>
                  ))}
                </div>
              ))}
              <ManagerFinanceCollectFeeStudentInfo selectedStudent={hydratedSelectedStudent} dueAmountText={`${tManagerUi('due_amount')} `} formatCurrency={formatCurrency} monthlyRate={liveMonthlyRate} onSelectCollectionType={(type) => applyCollectionType(type)} activeCollectionType={collectionType as ManagerFinanceCollectionType} />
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
              onToggleEnabled={(checked) => { setCompositeEnabled(checked); const r = resolveCycleRate(monthsToRenew); setDraftValue('amount', checked ? String(compositeItems.filter((i) => i.enabled).reduce((a, c) => a + c.amount, 0)) : r > 0 ? String(r) : ''); }}
              onToggleItem={(id) => setCompositeItems((prev) => { const next = prev.map((i) => i.id === id ? { ...i, enabled: !i.enabled } : i); setDraftValue('amount', String(next.filter((i) => i.enabled).reduce((s, i) => s + i.amount, 0))); return next; })}
              onUpdateAmount={(id, amt) => setCompositeItems((prev) => { const next = prev.map((i) => i.id === id ? { ...i, amount: amt } : i); setDraftValue('amount', String(next.filter((i) => i.enabled).reduce((s, i) => s + i.amount, 0))); return next; })}
            />

            <ManagerFinanceCollectFeePaymentDetailsCard
              activeCollectionLabel={activeCollectionOption.label} mode={mode} modeLabels={modeLabels} paymentDate={paymentDate} todayDateStr={todayDateStr} isFuturePaymentDate={isFuturePaymentDate}
              amount={amount} isAmountInvalid={isAmountInvalid} amountError={formState.errors.amount ? tManagerUi(formState.errors.amount.message ?? 'enter_valid_amount') : undefined}
              selectedStudent={hydratedSelectedStudent} studentDueMajor={studentDueMajor} studentDuePaise={studentDuePaise} targetReconciliationAmount={targetReconciliationAmount}
              total={total} isPartialPayment={isPartialPayment} isFullPayment={isFullPayment} isAdvancePayment={isAdvancePayment} remainingDuePaise={remainingDuePaise} promisedDate={promisedDate}
              collectionType={(collectionType || 'monthly') as ManagerFinanceCollectionType} txnId={txnId} isTxnIdMissing={isTxnIdMissing}
              txnIdError={formState.errors.txnId || isTxnIdMissing ? tManagerUi(formState.errors.txnId?.message ?? 'transaction_reference_required') : undefined}
              isSubmitted={formState.isSubmitted} collectedBy={collectedBy} couponCode={couponCode} couponStatus={coupon.couponStatus} couponFeedback={coupon.couponFeedback} lateFee={lateFee} lateFeeOverride={lateFeeOverride} remark={remark}
              isSubmitting={isSubmitting} isSubmitDisabled={isSubmitDisabled} formatCurrency={formatCurrency} toMinorUnits={toMinorUnits}
              onPaymentDateChange={(v) => setDraftValue('paymentDate', v)} onPromisedDateChange={(v) => setDraftValue('promisedDate', v)} onAmountChange={(v) => setDraftValue('amount', v)} onTxnIdChange={(v) => setDraftValue('txnId', v)} onCollectedByChange={setCollectedBy}
              onCouponCodeChange={(val) => { setDraftValue('couponCode', val); coupon.clearCoupon(); }}
              onApplyCoupon={() => { void coupon.handleApplyCoupon(); }}
              onClearCoupon={() => { setDraftValue('couponCode', ''); coupon.clearCoupon(); }}
              onLateFeeChange={(val) => setDraftValue('lateFee', val)} onLateFeeOverrideChange={setLateFeeOverride} onRemarkChange={(val) => setDraftValue('remark', val)} onCollect={handleClickCollect}
            >
              <div>
                <p className="fin-label" id="manager-collect-fee-payment-mode-label">{tManagerUi('payment_mode_23b35c')} <span className="fin-text-danger">*</span></p>
              <div className="flex gap-2 mt-1 flex-wrap" role="group" aria-labelledby="manager-collect-fee-payment-mode-label">
                {MANAGER_FINANCE_COLLECT_FEE_MODES.map((m) => (<button type="button" key={m} aria-pressed={mode === m} onClick={() => setDraftValue('mode', m)} className={`fin-badge min-h-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${mode === m ? 'fin-badge--info' : 'fin-badge--neutral'}`}>{modeLabels[m]}</button>))}
              </div>
              </div>
            </ManagerFinanceCollectFeePaymentDetailsCard>
          </div>
          <ManagerFinanceCollectFeeReceiptPreview
            selectedStudent={hydratedSelectedStudent} mode={mode} modeLabels={modeLabels} amount={amount} total={total} collectedBy={collectedBy}
            feeCategory={activeCategory.name} collectionTypeLabel={activeCollectionOption.label}
            billingMonth={collectionType === 'monthly' || collectionType === 'locker' ? billingCycleInfo.billingMonth : undefined}
            billingPeriod={collectionType === 'monthly' || collectionType === 'locker' ? billingCycleInfo.coverageLabel : collectionType === 'dues' ? tManagerUi('purpose_dues_clearance') : collectionType === 'fine' ? tManagerUi('purpose_late_penalty') : tManagerUi('purpose_partial_payment')}
            nextDueDate={collectionType === 'monthly' || collectionType === 'locker' ? billingCycleInfo.nextDueDateFormatted : undefined}
            balanceRemaining={remainingDuePaise} paymentDate={paymentDate} txnId={txnId} isSubmitting={isSubmitting} isCollectAvailable={true}
            receiptNumber={receiptNumber} lineItems={compositeEnabled ? compositeItems.filter((i) => i.enabled) : undefined} onCollect={handleClickCollect} onCancel={resetForm}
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

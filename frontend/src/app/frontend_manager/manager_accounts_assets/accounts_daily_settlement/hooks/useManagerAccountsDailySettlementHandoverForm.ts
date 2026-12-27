'use client';
// DATA FLOW: Modal open + Entry -> RHF v7 + Zod handover form -> validated async submission callback.

import { ManagerDailySettlementHandoverFormSchema, type ManagerDailySettlementHandoverFormValues } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/schemas/ManagerAccountsDailySettlementApiSchema';
import type { Entry, HandoverConfirmationData } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { closingBalanceToMajorRupees, type DenominationCounts } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDenominationHelpers';
import { buildWhatsAppHandoverSummary } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementWhatsApp';
import { buildHandoverFormDefaults, computeTotalPhysicalCash } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementHelpers';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { toast } from '@/lib/toast';

interface UseHandoverFormOptions {
  isOpen: boolean;
  entry?: Entry | null;
  defaultManagerName?: string;
  branchLabel?: string;
  onConfirmSettlement?: (data: HandoverConfirmationData) => Promise<boolean | void> | boolean | void;
  onClose: () => void;
}

/**
 * @description Manages RHF v7 + Zod state, dirty guard, clipboard summary, and async submit closure for the handover modal.
 * @dependencies Requires NextIntlClientProvider and react-hook-form/zod.
 * @edge-case Never fires fake success or closes modal before parent settlement resolves; preserves entered counts on error.
 */
export function useManagerAccountsDailySettlementHandoverForm({
  isOpen, entry, defaultManagerName = '', branchLabel, onConfirmSettlement, onClose,
}: UseHandoverFormOptions) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');
  const locale = useLocale();
  const expectedCashRupees = useMemo(() => closingBalanceToMajorRupees(entry?.closingBalance), [entry]);
  const form = useForm<ManagerDailySettlementHandoverFormValues>({
    resolver: zodResolver(ManagerDailySettlementHandoverFormSchema),
    defaultValues: buildHandoverFormDefaults(entry, defaultManagerName),
  });
  const [activeTab, setActiveTab] = useState<'counter' | 'receipt'>('counter');
  const [copied, setCopied] = useState(false);
  const [isPendingCloseConfirm, setIsPendingCloseConfirm] = useState(false);
  const [isSubmittingAsync, setIsSubmittingAsync] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);
  useEffect(() => {
    // Resets form cleanly each time the modal opens for a shift entry.
    if (!isOpen) return;
    form.reset(buildHandoverFormDefaults(entry, defaultManagerName));
    setActiveTab('counter');
    setIsPendingCloseConfirm(false);
    setIsSubmittingAsync(false);
  }, [isOpen, entry, defaultManagerName, form]);

  const isDirty = form.formState.isDirty;
  useEffect(() => {
    // Intercepts browser tab close/reload while handover inputs are modified.
    if (!isOpen || !isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isOpen, isDirty]);

  const counts = form.watch('counts');
  const retainedFloat = Number(form.watch('retainedFloat') || 0);
  const ownerName = form.watch('ownerName');
  const managerName = form.watch('managerName');
  const totalPhysicalCash = useMemo(() => computeTotalPhysicalCash(counts), [counts]);
  const discrepancy = totalPhysicalCash - expectedCashRupees;
  const handoverAmount = Math.max(0, totalPhysicalCash - (Number.isFinite(retainedFloat) ? retainedFloat : 0));

  const handleCountChange = useCallback((key: keyof DenominationCounts, value: string) => {
    const digits = value.replace(/\D/g, '');
    const parsed = digits === '' ? 0 : Math.max(0, Number.parseInt(digits, 10));
    form.setValue(`counts.${key}`, Number.isFinite(parsed) ? parsed : 0, { shouldDirty: true, shouldValidate: true });
  }, [form]);

  const handleResetCounts = useCallback(() => {
    form.setValue('counts', { n500: 0, n200: 0, n100: 0, n50: 0, n20: 0, n10: 0, coins: 0 }, { shouldDirty: true, shouldValidate: true });
    toast.info(tUi('toast_denom_reset'), { id: 'manager-settlement-denomination-reset' });
  }, [form, tUi]);

  const handleCopyWhatsApp = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      toast.error(tUi('toast_copy_failed'), { id: 'manager-settlement-copy-wa-error' });
      return;
    }
    try {
      await navigator.clipboard.writeText(buildWhatsAppHandoverSummary({
        entry, counts, totalPhysicalCash, expectedCashRupees, discrepancy, handoverAmount,
        retainedFloat, managerName, ownerName, branchLabel, locale, t: tUi,
      }));
      setCopied(true);
      toast.success(tUi('toast_copy_success'), { id: 'manager-settlement-copy-wa' });
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => { setCopied(false); copyTimerRef.current = null; }, 2500);
    } catch {
      toast.error(tUi('toast_copy_failed'), { id: 'manager-settlement-copy-wa-error' });
    }
  }, [entry, counts, totalPhysicalCash, expectedCashRupees, discrepancy, handoverAmount, retainedFloat, managerName, ownerName, branchLabel, locale, tUi]);

  const requestClose = useCallback(() => {
    if (isSubmittingAsync) return;
    if (isDirty) { setIsPendingCloseConfirm(true); return; }
    onClose();
  }, [isDirty, isSubmittingAsync, onClose]);

  const handleInvalid = useCallback((fieldErrors: FieldErrors<ManagerDailySettlementHandoverFormValues>) => {
    setActiveTab('counter');
    const firstKey = (['ownerName', 'managerName', 'retainedFloat', 'bankReferenceNumber', 'managerNotes'] as const).find((k) => Boolean(fieldErrors[k]));
    if (!firstKey) return;
    window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[name="${firstKey}"]`);
      if (typeof el?.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
    }, 0);
  }, []);

  const submitHandover = form.handleSubmit(async (values) => {
    if (!onConfirmSettlement) return;
    setIsSubmittingAsync(true);
    try {
      const result = await onConfirmSettlement({
        totalCounted: totalPhysicalCash, handoverToOwner: handoverAmount, retainedFloat: values.retainedFloat,
        discrepancy, ownerName: values.ownerName.trim(), managerName: values.managerName.trim(),
        bankReferenceNumber: values.bankReferenceNumber?.trim() || undefined, managerNotes: values.managerNotes?.trim() || undefined,
      });
      if (result === false) return;
      form.reset(values);
      onClose();
    } finally { setIsSubmittingAsync(false); }
  }, handleInvalid);

  return {
    form, counts, retainedFloat, ownerName, managerName, expectedCashRupees, totalPhysicalCash,
    discrepancy, handoverAmount, activeTab, setActiveTab, copied, isDirty,
    isSubmitting: isSubmittingAsync || form.formState.isSubmitting,
    isPendingCloseConfirm, setIsPendingCloseConfirm, handleCountChange, handleResetCounts,
    handleCopyWhatsApp, requestClose, submitHandover,
  };
}

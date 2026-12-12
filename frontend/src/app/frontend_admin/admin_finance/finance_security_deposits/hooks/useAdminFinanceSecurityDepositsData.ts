'use client';

import {
  fetchAdminSecurityDeposits,
  settleAdminSecurityDeposit,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.api';
import { ADMIN_FINANCE_DEMO_SECURITY_DEPOSITS } from '@/app/frontend_admin/admin_finance/finance_security_deposits/config/admin_finance_security_deposits.demo_data';
import type {
  AdminFinanceSecurityDeposit,
  SecurityDepositStatus,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

function mapDepositRow(
  r: Record<string, unknown>,
  idx: number,
  selectedBranchName: string | undefined,
  uuidMap: Record<number, string>
): AdminFinanceSecurityDeposit {
  const numericId = typeof r.id === 'number' ? r.id : idx + 1;
  uuidMap[numericId] = String(r.id ?? numericId);
  const st = String(r.status ?? 'held').trim().toUpperCase();
  const status: SecurityDepositStatus =
    st === 'REFUNDED' || st === 'SETTLED' ? 'refunded' : st === 'FORFEITED' ? 'forfeited' : 'held';
  return {
    id: numericId,
    studentName: String(r.memberName ?? r.studentName ?? 'Member'),
    smartId: String(r.memberCode ?? r.smartId ?? '—'),
    depositAmount: r.amountMinor !== undefined ? Math.round(Number(r.amountMinor) / 100) : Number(r.depositAmount ?? 0),
    collectedBy: String(r.collectedBy ?? 'Admin'),
    collectedDate: String(r.collectedDate ?? r.createdAt ?? '').slice(0, 10),
    deductionAmount: r.deductedMinor !== undefined ? Math.round(Number(r.deductedMinor) / 100) : Number(r.deductionAmount ?? 0),
    deductionReason: r.deductionReason ? String(r.deductionReason) : undefined,
    status,
    refundedDate: r.refundedDate ? String(r.refundedDate).slice(0, 10) : undefined,
    seat: r.seatNumber ? String(r.seatNumber) : r.seat ? String(r.seat) : undefined,
    phone: r.phone ? String(r.phone) : undefined,
    branch: String(r.branchName ?? r.branch ?? selectedBranchName ?? 'Main Branch'),
  };
}

export function useAdminFinanceSecurityDepositsData(
  isDemoMode: boolean,
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined
) {
  const [depositsList, setDepositsList] = useState<AdminFinanceSecurityDeposit[]>(() =>
    isDemoMode ? [...ADMIN_FINANCE_DEMO_SECURITY_DEPOSITS] : []
  );
  const [depositUuidMap, setDepositUuidMap] = useState<Record<number, string>>({});

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminSecurityDeposits(selectedBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load security deposits.', { id: 'security-deposits-load-error' });
          setDepositsList([]);
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? ((res.data as { items: unknown[] }).items)
            : [];
        const uuidMap: Record<number, string> = {};
        const mapped = rows.map((raw, idx) => mapDepositRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap));
        setDepositUuidMap(uuidMap);
        setDepositsList(mapped);
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load security deposits.', { id: 'security-deposits-load-error' });
          setDepositsList([]);
        }
      });
    return () => { active = false; };
  }, [isDemoMode, selectedBranchName, selectedBranchId]);

  const confirmRefund = (target: AdminFinanceSecurityDeposit, refundMode: 'cash' | 'upi' | 'bank', onDone: () => void) => {
    const netRefund = Math.max(0, target.depositAmount - (target.deductionAmount || 0));
    const today = new Date().toISOString().slice(0, 10);
    const applyRefund = () => {
      setDepositsList((prev) => prev.map((item) => (item.id === target.id ? { ...item, status: 'refunded', refundedDate: today } : item)));
      toast.success(`Exit clearance complete! Refund of ₹${netRefund.toLocaleString('en-IN')} disbursed for ${target.studentName} via ${refundMode.toUpperCase()}.`, { id: 'security-deposit-refund-complete' });
      onDone();
    };
    if (isDemoMode) { applyRefund(); return; }
    const backendId = depositUuidMap[target.id];
    if (!backendId) { toast.error('Unable to resolve security deposit ID.', { id: 'security-deposit-refund-error' }); return; }
    void settleAdminSecurityDeposit(backendId, {
      status: 'REFUNDED',
      deductionAmountMinor: Math.max(0, Math.round((target.deductionAmount || 0) * 100)),
      ...(target.deductionReason ? { deductionReason: target.deductionReason } : {}),
      refundedDate: today,
    })
      .then((res) => {
        if (!res.success) { toast.error(res.message || 'Failed to settle security deposit', { id: 'security-deposit-refund-error' }); return; }
        applyRefund();
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to settle security deposit', { id: 'security-deposit-refund-error' }));
  };

  const confirmDeduction = (target: AdminFinanceSecurityDeposit, amountStr: string, reasonStr: string, onDone: () => void) => {
    const amt = Number(amountStr) || 0;
    const newDeductionTotal = (target.deductionAmount || 0) + amt;
    const reasonText = reasonStr.trim() || 'Penalty';
    if (!isDemoMode && newDeductionTotal >= target.depositAmount) {
      const backendId = depositUuidMap[target.id];
      if (!backendId) { toast.error('Unable to resolve security deposit ID.', { id: 'security-deposit-deduction-error' }); return; }
      void settleAdminSecurityDeposit(backendId, {
        status: 'FORFEITED',
        deductionAmountMinor: Math.max(0, Math.round(newDeductionTotal * 100)),
        deductionReason: reasonText,
      })
        .then((res) => {
          if (!res.success) { toast.error(res.message || 'Failed to forfeit security deposit.', { id: 'security-deposit-deduction-error' }); return; }
          setDepositsList((prev) => prev.map((item) => (item.id === target.id ? { ...item, status: 'forfeited', deductionAmount: newDeductionTotal, deductionReason: reasonText } : item)));
          toast.success(`Deposit forfeited with ₹${amt.toLocaleString('en-IN')} deduction for ${target.studentName}.`, { id: 'security-deposit-deduction-applied' });
          onDone();
        })
        .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to forfeit security deposit.', { id: 'security-deposit-deduction-error' }));
      return;
    }
    setDepositsList((prev) => prev.map((item) => (item.id === target.id ? { ...item, deductionAmount: newDeductionTotal, deductionReason: reasonText } : item)));
    toast.success(`Deduction of ₹${amt.toLocaleString('en-IN')} applied to ${target.studentName} (${reasonStr}).`, { id: 'security-deposit-deduction-applied' });
    onDone();
  };

  return { depositsList, confirmRefund, confirmDeduction };
}

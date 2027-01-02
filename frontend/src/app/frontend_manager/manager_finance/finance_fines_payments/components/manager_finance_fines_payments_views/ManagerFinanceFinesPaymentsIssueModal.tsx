'use client';
// RESPONSIBILITY: Accessible dialog to issue a new manual member fine via POST /fines-payments with UUIDv4 idempotency.

import {
  createManagerFine,
  fetchManagerFineMemberCandidates,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import { createIdempotencyKey } from '@/lib/api';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Loader2, Plus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

interface MemberOption {
  id: string;
  name: string;
  smartId: string;
  status: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => Promise<void> | void;
}

export function ManagerFinanceFinesPaymentsIssueModal({ isOpen, onClose, onCreated }: Props) {
  const t = useTranslations('manager.manager_fines_payments.ui');
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [selectedMemberCache, setSelectedMemberCache] = useState<MemberOption | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [debouncedMemberSearch, setDebouncedMemberSearch] = useState('');
  const [memberId, setMemberId] = useState('');
  const [fineType, setFineType] = useState<'LATE_FEE' | 'LOST_KEY' | 'DISCIPLINE' | 'DAMAGE'>('LATE_FEE');
  const [amountRupees, setAmountRupees] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [reason, setReason] = useState('');
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const idempotencyRef = useRef<{ sig: string; key: string } | null>(null);

  useModalScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) {
      setMemberSearch('');
      setDebouncedMemberSearch('');
      return;
    }
    const timer = window.setTimeout(() => setDebouncedMemberSearch(memberSearch.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [isOpen, memberSearch]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setIsLoadingMembers(true);
    fetchManagerFineMemberCandidates(debouncedMemberSearch || undefined)
      .then((res) => {
        if (!active) return;
        if (res.success && Array.isArray(res.data)) setMembers(res.data);
        else if (!res.success) toast.error(resolveSafeApiErrorMessage(res.message, res.statusCode, t('issue_modal_toast_members_error')), { id: 'fines-issue-members-err' });
      })
      .catch(() => {
        if (active) toast.error(t('issue_modal_toast_members_error'), { id: 'fines-issue-members-err' });
      })
      .finally(() => {
        if (active) setIsLoadingMembers(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, debouncedMemberSearch, t]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, isSubmitting, onClose]);

  const mergedMembers = selectedMemberCache && !members.some((m) => m.id === selectedMemberCache.id)
    ? [selectedMemberCache, ...members]
    : members;

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number.parseFloat(amountRupees);
    if (!memberId) {
      toast.error(t('issue_modal_toast_member_required'), { id: 'fines-issue-member-req' });
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error(t('issue_modal_toast_amount_required'), { id: 'fines-issue-amt-req' });
      return;
    }
    const payload = {
      memberId,
      fineType,
      amountMinor: Math.round(amt * 100),
      ...(dueDate ? { dueDate } : {}),
      ...(reason.trim() ? { reason: reason.trim() } : {}),
    };
    const sig = JSON.stringify(payload);
    if (!idempotencyRef.current || idempotencyRef.current.sig !== sig) {
      idempotencyRef.current = { sig, key: createIdempotencyKey() };
    }
    setIsSubmitting(true);
    try {
      const res = await createManagerFine(payload, idempotencyRef.current.key);
      if (!res.success) {
        toast.error(resolveSafeApiErrorMessage(res.message, res.statusCode, t('issue_modal_toast_failed')), { id: 'fines-issue-err' });
        return;
      }
      idempotencyRef.current = null;
      toast.success(t('issue_modal_toast_success'), { id: 'fines-issue-ok' });
      setMemberId('');
      setAmountRupees('');
      setDueDate('');
      setReason('');
      await onCreated();
      onClose();
    } catch {
      toast.error(t('issue_modal_toast_unable'), { id: 'fines-issue-err' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-fine-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !isSubmitting) onClose(); }}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="relative w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 id="issue-fine-modal-title" className="text-base font-bold text-text-primary flex items-center gap-2">
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('issue_modal_title')}</span>
          </h2>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label={t('issue_modal_close_aria')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="issue-fine-member" className="block text-xs font-semibold text-text-secondary mb-1">{t('issue_modal_member_label')}</label>
            <SearchableCombobox
              id="issue-fine-member"
              value={memberId}
              disabled={isSubmitting}
              search={memberSearch}
              onSearchChange={setMemberSearch}
              onChange={(val) => {
                setMemberId(val);
                const found = mergedMembers.find((m) => m.id === val) ?? null;
                setSelectedMemberCache(found);
              }}
              placeholder={isLoadingMembers ? t('issue_modal_loading_members') : t('issue_modal_select_member')}
              searchPlaceholder="Search student name or Smart ID..."
              options={mergedMembers.map((m) => ({
                value: m.id,
                label: `${m.name}${m.smartId ? ` (${m.smartId})` : ''}`,
              }))}
              countLabel="students"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="issue-fine-type" className="block text-xs font-semibold text-text-secondary mb-1">{t('issue_modal_fine_type_label')}</label>
              <select
                id="issue-fine-type"
                value={fineType}
                disabled={isSubmitting}
                onChange={(e) => setFineType(e.target.value as 'LATE_FEE' | 'LOST_KEY' | 'DISCIPLINE' | 'DAMAGE')}
                className="w-full min-h-11 rounded-xl border border-border bg-input px-3 text-xs text-text-primary"
              >
                <option value="LATE_FEE">{t('issue_modal_type_late_fee')}</option>
                <option value="LOST_KEY">{t('issue_modal_type_lost_key')}</option>
                <option value="DISCIPLINE">{t('issue_modal_type_discipline')}</option>
                <option value="DAMAGE">{t('issue_modal_type_damage')}</option>
              </select>
            </div>

            <div>
              <label htmlFor="issue-fine-amount" className="block text-xs font-semibold text-text-secondary mb-1">{t('issue_modal_amount_label')}</label>
              <input
                id="issue-fine-amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                disabled={isSubmitting}
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                className="w-full min-h-11 rounded-xl border border-border bg-input px-3 text-xs text-text-primary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="issue-fine-due-date" className="block text-xs font-semibold text-text-secondary mb-1">{t('issue_modal_due_date_label')}</label>
            <input
              id="issue-fine-due-date"
              type="date"
              disabled={isSubmitting}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 text-xs text-text-primary"
            />
          </div>

          <div>
            <label htmlFor="issue-fine-reason" className="block text-xs font-semibold text-text-secondary mb-1">{t('issue_modal_reason_label')}</label>
            <input
              id="issue-fine-reason"
              type="text"
              maxLength={255}
              disabled={isSubmitting}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('issue_modal_reason_placeholder')}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 text-xs text-text-primary"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="min-h-11 px-4 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer"
          >
            {t('issue_modal_cancel')}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-11 items-center gap-1.5 px-4 rounded-xl bg-primary border border-primary text-xs font-semibold text-on-primary cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
            <span>{t('issue_modal_submit')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

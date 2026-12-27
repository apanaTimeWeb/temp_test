'use client';
// RESPONSIBILITY: Accessible seat retargeting modal with masked lead phones and honest WhatsApp draft dispatch.
import { ManagerAccountsSeatGapReportRetargetSelectors } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportRetargetSelectors';
import { useManagerSeatGapRetargetLeads } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/hooks/useManagerAccountsSeatGapReportData';
import { useManagerAccountsSeatGapReportDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/hooks/useManagerAccountsSeatGapReportDialogA11y';
import type { GapRow, MatchingLead } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { buildRetargetWhatsAppMessage, formatSeatGapMinorInr } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers';
import { getCurrentUser } from '@/lib/auth';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { Check, Clock, Copy, Megaphone, Send, Target, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

export type { MatchingLead };

export interface ManagerAccountsSeatGapReportRetargetModalProps {
  isOpen: boolean;
  seat: GapRow | null;
  onClose: () => void;
  onOfferSent?: (lead: MatchingLead, offerType: string) => void;
}

export function ManagerAccountsSeatGapReportRetargetModal({
  isOpen, seat, onClose, onOfferSent,
}: ManagerAccountsSeatGapReportRetargetModalProps) {
  const tUi = useTranslations('manager.manager_seat_gap_report.ui');
  const tErrors = useTranslations('manager.manager_seat_gap_report.errors');
  const leadsQuery = useManagerSeatGapRetargetLeads(isOpen);
  const leadsSource = leadsQuery.leads;
  const [selectedOfferType, setSelectedOfferType] = useState('early_bird');
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const active = isOpen && Boolean(seat);

  useModalScrollLock(active);
  const dialogRef = useManagerAccountsSeatGapReportDialogA11y(active, onClose);

  useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);

  const matchingLeads = useMemo(() => {
    if (!seat) return leadsSource;
    const shiftKey = seat.shift.toLowerCase();
    const matches = (lead: MatchingLead) => {
      const pref = lead.preferredShift.toLowerCase();
      if (!pref) return false;
      return (
        (shiftKey.includes('morning') && pref.includes('morning')) ||
        (shiftKey.includes('afternoon') && pref.includes('afternoon')) ||
        (shiftKey.includes('evening') && pref.includes('evening')) ||
        (shiftKey.includes('full') && pref.includes('full')) ||
        (shiftKey.includes('night') && pref.includes('night'))
      );
    };
    return [...leadsSource].sort((a, b) => Number(matches(b)) - Number(matches(a)));
  }, [leadsSource, seat]);

  useEffect(() => {
    if (matchingLeads.length > 0 && (!selectedLeadId || !matchingLeads.some((l) => l.id === selectedLeadId))) {
      setSelectedLeadId(matchingLeads[0].id);
    }
  }, [matchingLeads, selectedLeadId]);

  const activeLead = useMemo(() => matchingLeads.find((l) => l.id === selectedLeadId) ?? matchingLeads[0], [matchingLeads, selectedLeadId]);
  const libraryName = useMemo(() => {
    const user = getCurrentUser('manager');
    return user?.libraryName ?? user?.branchName;
  }, []);

  const generatedMessage = useMemo(() => {
    if (!seat || !activeLead) return '';
    return buildRetargetWhatsAppMessage(seat, activeLead, selectedOfferType, libraryName);
  }, [seat, activeLead, selectedOfferType, libraryName]);

  const handleCopyMessage = async () => {
    if (!generatedMessage || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      toast.error(tUi('toast_retarget_copy_failed'), { id: 'manager-seat-gap-copy-wa-error' });
      return;
    }
    try {
      await navigator.clipboard.writeText(generatedMessage);
      setCopied(true);
      toast.success(tUi('toast_retarget_copied'), { id: 'manager-seat-gap-copy-wa' });
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => { setCopied(false); copyTimerRef.current = null; }, 2500);
    } catch {
      toast.error(tUi('toast_retarget_copy_failed'), { id: 'manager-seat-gap-copy-wa-error' });
    }
  };

  const handleSendWhatsApp = () => {
    if (!activeLead) return;
    const cleanPhone = activeLead.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      toast.error(tUi('toast_retarget_missing_phone'), { id: 'manager-seat-gap-missing-phone' });
      return;
    }
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(generatedMessage)}`;
    if (typeof window !== 'undefined') window.open(waUrl, '_blank', 'noopener,noreferrer');
    recordManualWhatsappDispatch({
      recipientPhone: cleanPhone,
      messageContent: generatedMessage,
      messageType: 'retarget',
    });
    toast.info(tUi('toast_retarget_draft_opened', { name: activeLead.name }), { id: 'manager-seat-gap-send-wa' });
    onOfferSent?.(activeLead, selectedOfferType);
  };

  const handleCopyDraftForAll = async () => {
    if (generatedMessage && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(generatedMessage);
        toast.info(tUi('toast_retarget_broadcast_notice', { count: matchingLeads.length }), { id: 'manager-seat-gap-broadcast' });
      } catch {
        toast.error(tUi('toast_retarget_copy_failed'), { id: 'manager-seat-gap-copy-wa-error' });
        return;
      }
    } else {
      toast.error(tUi('toast_retarget_copy_failed'), { id: 'manager-seat-gap-copy-wa-error' });
      return;
    }
    if (onOfferSent && activeLead) onOfferSent(activeLead, 'broadcast_draft_copied');
    onClose();
  };

  if (!active || !seat) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="retarget-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-page/80 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div ref={dialogRef} tabIndex={-1} className="relative w-full max-w-2xl rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden my-4 focus:outline-none">
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-border bg-surface-highlight">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text border border-border flex items-center justify-center shrink-0">
              <Target size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="retarget-modal-title" className="text-base font-bold text-text-primary">{tUi('retarget_modal_title')}</h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-warning-bg text-warning-text border border-warning">{seat.seatNo} • {seat.shift}</span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">{tUi('retarget_modal_subtitle', { days: seat.gapDays })}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={tUi('close_dialog')} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 py-3 bg-warning-bg border-b border-warning flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Clock size={18} strokeWidth={2} className="text-warning-text shrink-0" aria-hidden="true" />
            <span className="text-warning-text font-medium">{tUi('retarget_vacant_duration', { days: seat.gapDays })}</span>
            <span className="text-border">•</span>
            <span className="text-danger-text font-medium">{tUi('retarget_revenue_lost', { amount: formatSeatGapMinorInr(seat.revenueLoss, seat.currency) })}</span>
          </div>
          <span className="text-xs text-warning-text font-semibold">{tUi('retarget_matching_leads_badge', { count: matchingLeads.length })}</span>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[65vh] overflow-y-auto">
          {leadsQuery.isError && (
            <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-semibold text-danger-text">{leadsQuery.error}</span>
              <button
                type="button"
                onClick={() => void leadsQuery.refetch()}
                className="inline-flex min-h-11 items-center justify-center px-3 py-1.5 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
              >
                {tErrors('RETRY')}
              </button>
            </div>
          )}
          <ManagerAccountsSeatGapReportRetargetSelectors
            matchingLeads={matchingLeads}
            isLoadingLeads={leadsQuery.isPending}
            selectedLeadId={selectedLeadId}
            onSelectLead={setSelectedLeadId}
            selectedOfferType={selectedOfferType}
            onSelectOfferType={setSelectedOfferType}
          />
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">{tUi('retarget_step_3')}</span>
              <button type="button" onClick={() => void handleCopyMessage()} className="inline-flex min-h-11 items-center gap-1.5 px-2.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer rounded-lg hover:bg-surface-hover">
                {copied ? <Check size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" /> : <Copy size={18} strokeWidth={2} aria-hidden="true" />}
                <span>{copied ? tUi('copied') : tUi('copy_text')}</span>
              </button>
            </div>
            <div className="p-3.5 rounded-xl bg-card border border-border text-text-primary">
              <div className="max-w-md ml-auto bg-success-bg p-3 rounded-xl space-y-1 text-xs border border-success">
                <p className="whitespace-pre-wrap leading-relaxed select-text">{generatedMessage}</p>
                <div className="text-right text-xs text-success-text pt-0.5">{tUi('retarget_wa_preview_tag')}</div>
              </div>
            </div>
            <p className="mt-2 text-xs text-text-secondary" role="note">
              {tUi('retarget_manual_dispatch_notice')}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-4 sm:p-5 border-t border-border bg-surface-highlight">
          <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
            {tUi('cancel')}
          </button>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button type="button" disabled={matchingLeads.length === 0} onClick={() => void handleCopyDraftForAll()} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text text-xs font-semibold cursor-pointer disabled:opacity-50">
              <Megaphone size={18} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('retarget_copy_broadcast_btn', { count: matchingLeads.length })}</span>
            </button>
            <button type="button" disabled={!activeLead} onClick={handleSendWhatsApp} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-success text-on-success text-xs font-bold shadow-card cursor-pointer disabled:opacity-50">
              <Send size={18} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('retarget_send_wa_btn', { name: activeLead?.name || tUi('student_fallback') })}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsSeatGapReportRetargetModal;

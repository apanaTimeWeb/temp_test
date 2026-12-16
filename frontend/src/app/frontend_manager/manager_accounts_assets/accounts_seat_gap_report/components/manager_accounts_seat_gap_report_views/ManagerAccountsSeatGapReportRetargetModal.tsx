'use client';

import '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_styles/ManagerAccountsSeatGapReportStyles.css';
import { ManagerAccountsSeatGapReportRetargetSelectors } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportRetargetSelectors';
import type {
  GapRow,
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import {
  buildRetargetWhatsAppMessage,
  formatSeatGapMinorInr,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers';
import { useManagerSeatGapRetargetLeads } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/hooks/useManagerAccountsSeatGapReportData';
import { Check, Clock, Copy, Megaphone, Send, Target, X } from 'lucide-react';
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
  isOpen,
  seat,
  onClose,
  onOfferSent,
}: ManagerAccountsSeatGapReportRetargetModalProps) {
  const leadsSource = useManagerSeatGapRetargetLeads(isOpen);
  const [selectedOfferType, setSelectedOfferType] = useState<string>('early_bird');
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  const matchingLeads = useMemo(() => {
    if (!seat) return leadsSource;
    const shiftKeyword = seat.shift.toLowerCase();
    const isShiftMatch = (lead: MatchingLead) => {
      const pref = lead.preferredShift.toLowerCase();
      return (
        (shiftKeyword.includes('morning') && pref.includes('morning')) ||
        (shiftKeyword.includes('afternoon') && pref.includes('afternoon')) ||
        (shiftKeyword.includes('night') && pref.includes('night'))
      );
    };
    return [...leadsSource].sort((a, b) => Number(isShiftMatch(b)) - Number(isShiftMatch(a)));
  }, [leadsSource, seat]);

  useEffect(() => {
    if (matchingLeads.length > 0 && (!selectedLeadId || !matchingLeads.some((l) => l.id === selectedLeadId))) {
      setSelectedLeadId(matchingLeads[0].id);
    }
  }, [matchingLeads, selectedLeadId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const activeLead = useMemo(() => matchingLeads.find((l) => l.id === selectedLeadId) || matchingLeads[0], [matchingLeads, selectedLeadId]);

  const generatedMessage = useMemo(() => {
    if (!seat || !activeLead) return '';
    return buildRetargetWhatsAppMessage(seat, activeLead, selectedOfferType);
  }, [seat, activeLead, selectedOfferType]);

  const handleCopyMessage = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(generatedMessage);
      setCopied(true);
      toast.success('Retargeting WhatsApp offer copied!', { id: 'manager-seat-gap-copy-wa' });
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => { setCopied(false); copyTimerRef.current = null; }, 2500);
    }
  };

  const handleSendWhatsApp = () => {
    if (!activeLead) return;
    const cleanPhone = activeLead.phone.replace(/\D/g, '');
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(generatedMessage)}`;
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
    toast.success(`WhatsApp seat offer dispatched to ${activeLead.name}!`, { id: 'manager-seat-gap-send-wa' });
    onOfferSent?.(activeLead, selectedOfferType);
  };

  const handleBroadcastAll = () => {
    toast.success(`Broadcast offer sent to all ${matchingLeads.length} matching leads for ${seat?.seatNo}!`, {
      id: 'manager-seat-gap-broadcast',
    });
    if (onOfferSent && activeLead) onOfferSent(activeLead, 'broadcast_all');
    onClose();
  };

  if (!isOpen || !seat) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="retarget-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-overlay-backdrop backdrop-blur-xs motion-safe:animate-in fade-in motion-safe:duration-fast overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card shadow-2xl overflow-hidden my-4">
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border bg-surface-highlight">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary-text border border-primary flex items-center justify-center shrink-0">
              <Target size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="retarget-modal-title" className="text-base font-bold text-text-primary">Seat Retargeting: Match Inquiries & Send Offer</h2>
                <span className="text-micro px-2.5 py-0.5 rounded-full font-bold bg-warning-bg text-warning dark:text-warning border border-warning-bg">
                  {seat.seatNo} • {seat.shift}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">Convert idle vacancy ({seat.gapDays} days gap) into active revenue with targeted offers</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer" aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-3 bg-warning-bg border-b border-warning-bg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-warning dark:text-warning" />
            <span className="text-warning dark:text-warning font-medium">Vacant duration: <strong className="text-text-secondary dark:text-on-primary">{seat.gapDays} days</strong></span>
            <span className="text-border">•</span>
            <span className="text-danger dark:text-danger font-medium">
              Revenue Lost: <strong className="text-danger dark:text-danger">{formatSeatGapMinorInr(seat.revenueLoss)}</strong>
            </span>
          </div>
          <span className="text-micro text-warning dark:text-warning font-semibold bg-warning-bg px-2 py-0.5 rounded-md">
            🎯 {matchingLeads.length} Matching Student Leads Found
          </span>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          <ManagerAccountsSeatGapReportRetargetSelectors
            matchingLeads={matchingLeads}
            selectedLeadId={selectedLeadId}
            onSelectLead={setSelectedLeadId}
            selectedOfferType={selectedOfferType}
            onSelectOfferType={setSelectedOfferType}
          />

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">3. Live WhatsApp Offer Message Preview</label>
              <button type="button" onClick={handleCopyMessage} className="text-xs text-text-secondary hover:text-text-primary flex items-center gap-1 cursor-pointer">
                {copied ? <Check size={12} className="text-success dark:text-success" /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </button>
            </div>
            <div className="p-3.5 rounded-xl sgr-wa-preview-box border text-text-primary font-sans shadow-sm">
              <div className="max-w-md ml-auto sgr-wa-bubble p-3 rounded-xl rounded-tr-xs space-y-1 text-xs">
                <p className="whitespace-pre-wrap leading-relaxed select-text font-normal">{generatedMessage}</p>
                <div className="text-right text-micro text-success dark:text-success opacity-75 pt-0.5">WhatsApp Preview • Ready to send</div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-4 sm:p-5 border-t border-border bg-surface-highlight">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer">
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleBroadcastAll} className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary bg-primary-soft hover:bg-primary-soft text-primary-text text-xs font-semibold motion-safe:transition-colors cursor-pointer" title="Send to all matching leads">
              <Megaphone size={13} />
              <span>Broadcast to All ({matchingLeads.length})</span>
            </button>
            <button type="button" onClick={handleSendWhatsApp} className="sgr-wa-send-btn inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-success-bg hover:bg-success-bg text-on-primary text-xs font-bold shadow-md motion-safe:transition-all cursor-pointer">
              <Send size={13} />
              <span>Send WhatsApp Offer to {activeLead?.name || 'Student'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsSeatGapReportRetargetModal;

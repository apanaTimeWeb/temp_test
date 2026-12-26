'use client';
// RESPONSIBILITY: Masked-PII lead selector and offer incentive picker for seat retargeting.
import { MANAGER_SEAT_GAP_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import type { MatchingLead } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { formatSeatGapInrRupees, maskSeatGapPhone } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers';
import { displayValue } from '@/lib/display_value';
import { CheckCircle2, Gift, Megaphone, Percent, Tag } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  matchingLeads: MatchingLead[];
  isLoadingLeads?: boolean;
  selectedLeadId: string;
  onSelectLead: (id: string) => void;
  selectedOfferType: string;
  onSelectOfferType: (id: string) => void;
}

export function ManagerAccountsSeatGapReportRetargetSelectors({
  matchingLeads, isLoadingLeads = false, selectedLeadId, onSelectLead, selectedOfferType, onSelectOfferType,
}: Props) {
  const tUi = useTranslations('manager.manager_seat_gap_report.ui');
  const offerOptions = [
    { id: 'early_bird', label: tUi('offer_early_bird_label', { amount: formatSeatGapInrRupees(MANAGER_SEAT_GAP_LIMITS.EARLY_BIRD_WAIVER_RUPEES) }), desc: tUi('offer_early_bird_desc'), icon: Gift },
    { id: 'trial', label: tUi('offer_trial_label'), desc: tUi('offer_trial_desc'), icon: Tag },
    { id: 'percent', label: tUi('offer_percent_label'), desc: tUi('offer_percent_desc'), icon: Percent },
    { id: 'immediate', label: tUi('offer_immediate_label'), desc: tUi('offer_immediate_desc'), icon: Megaphone },
  ];

  return (
    <>
      <div>
        <span className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-2">
          {tUi('retarget_step_1')}
        </span>
        {isLoadingLeads ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" aria-busy="true">
            <div className="min-h-16 rounded-xl border border-border bg-surface-highlight motion-safe:animate-pulse" />
            <div className="min-h-16 rounded-xl border border-border bg-surface-highlight motion-safe:animate-pulse" />
          </div>
        ) : matchingLeads.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface-highlight p-4 text-xs text-text-secondary">
            {tUi('retarget_no_leads')}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {matchingLeads.map((lead) => {
              const isSelected = selectedLeadId === lead.id;
              return (
                <button
                  key={lead.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectLead(lead.id)}
                  className={`min-h-11 p-3 rounded-xl border text-left cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                    isSelected ? 'border-primary bg-primary-subtle text-text-primary' : 'border-border bg-card hover:bg-surface-hover text-text-secondary'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs text-text-primary">{displayValue(lead.name)}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded font-bold uppercase ${
                        lead.intent === 'Hot'
                          ? 'bg-danger-bg text-danger-text'
                          : lead.intent === 'Trial'
                            ? 'bg-info-bg text-info-text'
                            : 'bg-warning-bg text-warning-text'
                      }`}>
                        {lead.intent}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary font-mono">
                      {maskSeatGapPhone(lead.phone)} • {tUi('retarget_inquired_date', { date: displayValue(lead.inquiryDate) })}
                    </p>
                    <p className="text-xs text-primary-text">
                      {tUi('retarget_prefers', { shift: lead.preferredShift?.trim() || tUi('any_shift'), budget: displayValue(lead.budget) })}
                    </p>
                  </div>
                  {isSelected && <CheckCircle2 size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <span className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-2">
          {tUi('retarget_step_2')}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {offerOptions.map((offer) => {
            const Icon = offer.icon;
            const isSelected = selectedOfferType === offer.id;
            return (
              <button
                key={offer.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectOfferType(offer.id)}
                className={`min-h-11 p-3 rounded-xl border text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isSelected ? 'border-success bg-success-bg text-success-text font-bold' : 'border-border bg-card hover:bg-surface-hover text-text-secondary'
                }`}
              >
                <Icon size={18} strokeWidth={2} className="mx-auto mb-1" aria-hidden="true" />
                <p className="text-xs leading-tight font-semibold">{offer.label}</p>
                <p className="text-xs mt-0.5 text-text-secondary">{offer.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

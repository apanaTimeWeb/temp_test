'use client';
// RESPONSIBILITY: Display branch limit overage warning, upgrade plan CTA, and additional branch expansion request form.
import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Send, ShieldAlert } from 'lucide-react';
import { SUPERADMIN_BRANCHES_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/config/superadmin_branches_overview.url_config';
import type { SuperadminLibraryOption } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

interface SuperadminBranchesOverviewQuotaBlockBannerProps {
  library: SuperadminLibraryOption;
  onRequestSubmitted?: (note: string) => void;
}

function formatOrdinal(value: number): string {
  const n = Math.max(1, Math.floor(value));
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

export default function SuperadminBranchesOverviewQuotaBlockBanner({
  library,
  onRequestSubmitted,
}: SuperadminBranchesOverviewQuotaBlockBannerProps) {
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [requestNote, setRequestNote] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const nextBranchLabel = formatOrdinal(Math.max(library.currentBranchCount, library.maxBranchesAllowed) + 1);

  const handleSendRequest = (e?: React.MouseEvent | React.KeyboardEvent) => {
    e?.preventDefault();
    if (!requestNote.trim()) return;
    setIsSubmitted(true);
    setShowRequestForm(false);
    onRequestSubmitted?.(requestNote.trim());
  };

  return (
    <div className="rounded-xl border border-border bg-danger-bg p-4 space-y-3" role="alert">
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="w-5 h-5 text-danger-text shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-xs font-bold text-danger-text">
              Branch Creation Blocked — Plan Limit Reached
            </h4>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-danger-bg text-danger-text border border-border">
              {library.currentBranchCount} of {library.maxBranchesAllowed} Branches Used
            </span>
          </div>
          <p className="text-xs text-danger-text mt-1 leading-relaxed">
            Library <strong>{library.name}</strong> has already provisioned all {library.maxBranchesAllowed} allowed branches in its current plan. Creating an additional {nextBranchLabel} branch requires upgrading the plan or obtaining SuperAdmin expansion approval.
          </p>
        </div>
      </div>

      {isSubmitted ? (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-success-bg border border-border text-success-text text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-success-text shrink-0" />
          <span>Branch expansion request submitted to SuperAdmin. You will be notified once reviewed.</span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5 pt-1 border-t border-border">
          {/* Upgrade Plan CTA */}
          <Link
            href={SUPERADMIN_BRANCHES_OVERVIEW_ROUTES.SUPERADMIN_BRANCHES_OVERVIEW_URLS.PLANS_CATALOG}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-warning text-on-warning text-xs font-bold motion-safe:transition-all shadow-xs hover:bg-warning"
          >
            Upgrade Plan <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          {/* Request Additional Branch CTA */}
          <button
            type="button"
            onClick={() => setShowRequestForm(!showRequestForm)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-danger-text text-xs font-semibold motion-safe:transition-all cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {showRequestForm ? 'Cancel Request' : 'Request Additional Branch'}
          </button>
        </div>
      )}

      {/* Inline Branch Expansion Request Panel (div instead of nested form to avoid invalid HTML inside Create Branch form) */}
      {showRequestForm && !isSubmitted && (
        <div role="group" aria-label={`Business Justification for ${nextBranchLabel} Branch`} className="mt-2.5 p-3 rounded-lg bg-card border border-border space-y-2.5">
          <label htmlFor="sa-branch-expansion-note" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider">
            Business Justification for {nextBranchLabel} Branch
          </label>
          <textarea
            id="sa-branch-expansion-note"
            maxLength={1000}
            rows={2}
            value={requestNote}
            onChange={(e) => setRequestNote(e.target.value)}
            placeholder="e.g. Opening new branch in South Delhi campus next month with 120 seats capacity..."
            className="w-full rounded-lg border border-border bg-input p-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowRequestForm(false)}
              className="min-h-11 px-3 py-2 rounded-lg text-xs text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSendRequest}
              disabled={!requestNote.trim()}
              className="min-h-11 px-3.5 py-2 rounded-lg bg-danger hover:opacity-90 text-on-danger text-xs font-bold motion-safe:transition-all shadow-card cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              Submit Request
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// components/SuperadminUsageQuotaRequestsTable.tsx
// RESPONSIBILITY: Display interactive table of quota expansion requests with 1-click review action buttons.
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { SuperadminUsageQuotaRequestsPagination } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsPagination';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTES } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/config/superadmin_usage_quota_requests.url_config';
import {
  Building2,
  ExternalLink,
  HardDrive,
  MessageSquare,
  ShieldCheck,
  Zap,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
} from 'lucide-react';
import type {
  QuotaUpgradeRequestRecord,
  QuotaRequestResourceType,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';
import {
  QUOTA_RESOURCE_TYPE_LABELS,
  QUOTA_STATUS_BADGES,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/constants/SuperadminUsageQuotaRequestsConstants';

interface SuperadminUsageQuotaRequestsTableProps {
  requests: QuotaUpgradeRequestRecord[];
  onApprove: (req: QuotaUpgradeRequestRecord) => void;
  onReject: (req: QuotaUpgradeRequestRecord) => void;
  page?: number;
  pageSize?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

function getResourceIcon(type: QuotaRequestResourceType) {
  switch (type) {
    case 'BRANCH':
      return <Building2 className="h-3.5 w-3.5" />;
    case 'STORAGE':
      return <HardDrive className="h-3.5 w-3.5" />;
    case 'SMS':
    case 'WHATSAPP':
      return <MessageSquare className="h-3.5 w-3.5" />;
    case 'ADMIN':
      return <ShieldCheck className="h-3.5 w-3.5" />;
    case 'STAFF':
    case 'MEMBER':
      return <Users className="h-3.5 w-3.5" />;
    case 'API':
    default:
      return <Zap className="h-3.5 w-3.5" />;
  }
}

export function SuperadminUsageQuotaRequestsTable({
  requests,
  onApprove,
  onReject,
  page: controlledPage,
  pageSize: controlledPageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: SuperadminUsageQuotaRequestsTableProps) {
  const t = useTranslations('SUPERADMIN_USAGE_QUOTA_REQUESTS');
  const [localPage, setLocalPage] = useState(0);
  const [localPageSize, setLocalPageSize] = useState(10);

  const isServerPaginated =
    typeof totalItems === 'number' && typeof onPageChange === 'function';
  const activePage = isServerPaginated ? (controlledPage ?? 0) : localPage;
  const activePageSize = isServerPaginated ? (controlledPageSize ?? 10) : localPageSize;
  const activeTotal = isServerPaginated ? totalItems : requests.length;

  const paginatedRequests = useMemo(() => {
    if (isServerPaginated) return requests;
    return requests.slice(activePage * activePageSize, (activePage + 1) * activePageSize);
  }, [isServerPaginated, requests, activePage, activePageSize]);
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-surface text-text-secondary uppercase tracking-wider font-bold">
              <th scope="col" className="py-3.5 px-4 whitespace-nowrap">Library & Plan</th>
              <th scope="col" className="py-3.5 px-4 whitespace-nowrap">Resource Type</th>
              <th scope="col" className="py-3.5 px-4 whitespace-nowrap">Current → Requested</th>
              <th scope="col" className="py-3.5 px-4">Business Justification</th>
              <th scope="col" className="py-3.5 px-4 whitespace-nowrap">Submitted By</th>
              <th scope="col" className="py-3.5 px-4 whitespace-nowrap">Status</th>
              <th scope="col" className="py-3.5 px-4 whitespace-nowrap text-right">SuperAdmin Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedRequests.map((req) => {
              const resConfig = QUOTA_RESOURCE_TYPE_LABELS[req.resourceType];
              const statusConfig = QUOTA_STATUS_BADGES[req.status];
              const isPending = req.status === 'PENDING';

              return (
                <tr key={req.id} className="hover:bg-surface-hover motion-safe:transition-colors group">
                  {/* Library & Plan */}
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-text-primary group-hover:text-warning-text motion-safe:transition-colors">
                      {req.libraryName}
                    </div>
                    <div className="text-xs text-text-secondary mt-0.5 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-surface text-text-primary border border-border">
                        {req.planName}
                      </span>
                    </div>
                  </td>

                  {/* Resource Type */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${resConfig.badgeClass}`}
                    >
                      {getResourceIcon(req.resourceType)}
                      {resConfig.label}
                    </span>
                  </td>

                  {/* Current vs Requested Limit */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-text-secondary font-semibold">
                        {req.currentLimit} {req.unit}
                      </span>
                      <ArrowRight className="h-3 w-3 text-text-secondary" />
                      <span className="text-success-text font-bold">
                        {req.requestedLimit} {req.unit}
                      </span>
                    </div>
                    <div className="text-xs text-text-secondary mt-0.5">
                      Used: {req.currentUsage} / {req.currentLimit}
                    </div>
                    {req.status === 'APPROVED' && req.approvedLimit !== undefined && (
                      <div className="text-xs font-semibold text-success-text mt-0.5">
                        {t('table_approved_quote', { limit: req.approvedLimit, unit: req.unit })}
                      </div>
                    )}
                  </td>

                  {/* Business Justification */}
                  <td className="py-3.5 px-4 min-w-[220px] max-w-[320px]">
                    <p className="text-text-secondary line-clamp-2 leading-relaxed">
                      {req.businessJustification}
                    </p>
                    {req.reviewNotes && (
                      <p className="text-xs text-success-text mt-1 flex items-center gap-1">
                        <CheckCircle2 className="h-2.5 w-2.5" /> {req.reviewNotes}
                      </p>
                    )}
                    {req.rejectionReason && (
                      <p className="text-xs text-danger-text mt-1 flex items-center gap-1">
                        <XCircle className="h-2.5 w-2.5" /> {req.rejectionReason}
                      </p>
                    )}
                  </td>

                  {/* Submitted By */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-text-secondary">
                    <div className="font-semibold text-text-primary">{req.submittedBy.name}</div>
                    <div className="text-xs text-text-secondary">{req.submittedBy.role}</div>
                  </td>

                  {/* Status Badge */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusConfig.badgeClass}`}
                    >
                      {isPending && <Clock className="h-2.5 w-2.5 motion-safe:animate-pulse" />}
                      {statusConfig.label}
                    </span>
                  </td>

                  {/* SuperAdmin Action */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-right">
                    {isPending ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onApprove(req)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-success-bg text-success-text hover:bg-surface-hover border border-success-border text-xs font-bold motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-95"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onReject(req)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-danger-bg text-danger-text hover:bg-surface-hover border border-danger-border text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-95"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    ) : req.status === 'APPROVED' ? (
                      <Link
                        href={SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTES.subscriptions}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-warning-bg text-warning-text border border-warning-border text-xs font-semibold hover:opacity-90 motion-safe:transition-opacity"
                      >
                        {t('table_upgrade_plan')}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="text-xs text-text-secondary italic">{t('table_rejected_status')}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <SuperadminUsageQuotaRequestsPagination
        page={activePage}
        pageSize={activePageSize}
        totalItems={activeTotal}
        onPageChange={(next) => (onPageChange ? onPageChange(next) : setLocalPage(next))}
        onPageSizeChange={(nextSize) => {
          if (onPageSizeChange) {
            onPageSizeChange(nextSize);
          } else {
            setLocalPageSize(nextSize);
            setLocalPage(0);
          }
        }}
        itemLabel="quota requests"
      />
    </div>
  );
}
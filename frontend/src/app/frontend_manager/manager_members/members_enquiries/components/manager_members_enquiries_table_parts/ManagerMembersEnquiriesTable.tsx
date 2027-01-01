'use client';
import { useLocale, useTranslations } from 'next-intl';

import { ManagerMembersEnquiriesDesktopRow } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_table_parts/ManagerMembersEnquiriesDesktopRow';
import { ManagerMembersEnquiriesMobileCards } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_table_parts/ManagerMembersEnquiriesMobileCards';
import {
  ManagerMembersEnquiriesShiftBadge,
  ManagerMembersEnquiriesStatusBadge,
  ManagerMembersEnquiriesTablePagination,
} from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_table_parts/ManagerMembersEnquiriesTableBadges';
import { ManagerMembersEnquiriesLostReasonModal } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_widgets/ManagerMembersEnquiriesLostReasonModal';
import { MANAGER_MEMBERS_ENQUIRIES_ROUTES } from '@/app/frontend_manager/manager_members/members_enquiries/config/manager_members_enquiries.url_config';
import type { ManagerMembersEnquiriesTableProps } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesComponentTypes';
import type { ManagerMembersEnquiriesEnquiry, ManagerMembersEnquiriesEnquiryStatus } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import { getManagerEnquiriesDemoPassWhatsAppUrl } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesUtilities';
import { ArrowDown, ArrowUp, ArrowUpDown, PhoneCall, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react';

export function ManagerMembersEnquiriesTable({
  filtered,
  selectedIds = [],
  onToggleSelectOne,
  onToggleSelectAll,
  onQuickWhatsApp,
  onMarkLost,
  serverTotal,
  serverPage,
  serverPageSize,
  onServerPageChange,
  onServerPageSizeChange,
}: ManagerMembersEnquiriesTableProps) {
  const tManagerUi = useTranslations('manager.manager_enquiries.ui');
  const locale = useLocale();
  const router = useRouter();
  const statusLabels: Record<ManagerMembersEnquiriesEnquiryStatus, string> = {
    New: tManagerUi('new'),
    Visited: tManagerUi('visited'),
    Interested: tManagerUi('interested'),
    Converted: tManagerUi('converted'),
    Lost: tManagerUi('lost'),
  };
  const shiftLabels: Record<string, string> = {
    Morning: tManagerUi('shift_morning'),
    Afternoon: tManagerUi('shift_afternoon'),
    Evening: tManagerUi('shift_evening'),
    Night: tManagerUi('shift_night'),
    'Full Day': tManagerUi('shift_full_day'),
    'Not specified': tManagerUi('not_specified'),
  };

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [lostModalEnquiry, setLostModalEnquiry] = useState<ManagerMembersEnquiriesEnquiry | null>(null);

  type EnqSortField = 'name' | 'phone' | 'shift' | 'status' | 'handledBy' | 'addedDate';
  const [sortField, setSortField] = useState<EnqSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const toggleSort = (field: EnqSortField) => {
    setPage(0);
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedEnquiries = useMemo(() => {
    if (!sortField) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = String(a[sortField] ?? '');
      const bVal = String(b[sortField] ?? '');
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortField, sortDirection]);

  if (filtered.length === 0) {
    return (
      <div className="menq-surface-card rounded-2xl border p-12 text-center shadow-xl">
        <PhoneCall size={44} className="text-primary-text mx-auto mb-4 opacity-80" />
        <p className="text-text-primary font-bold text-lg mb-2">{tManagerUi('no_enquiries_found')}</p>
        <p className="text-text-secondary text-sm mb-6">{tManagerUi('try_a_different_search_or_status_filter')}</p>
        <button
          type="button"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-sm shadow-lg motion-safe:transition-all cursor-pointer"
          onClick={() => router.push(MANAGER_MEMBERS_ENQUIRIES_ROUTES.ADD)}
        >
          <Plus size={16} /> {tManagerUi('add_enquiry')}
        </button>
      </div>
    );
  }

  const isServerPaginated =
    typeof serverTotal === 'number' &&
    typeof serverPage === 'number' &&
    typeof serverPageSize === 'number' &&
    typeof onServerPageChange === 'function' &&
    typeof onServerPageSizeChange === 'function';

  const totalRows = isServerPaginated ? serverTotal : sortedEnquiries.length;
  const activePageSize = isServerPaginated ? serverPageSize : pageSize;
  const pageCount = Math.max(1, Math.ceil(totalRows / activePageSize));
  const effectivePage = isServerPaginated ? Math.min(Math.max(0, serverPage - 1), pageCount - 1) : Math.min(page, pageCount - 1);
  const paginated = isServerPaginated
    ? sortedEnquiries
    : sortedEnquiries.slice(effectivePage * activePageSize, (effectivePage + 1) * activePageSize);
  const startItem = totalRows === 0 ? 0 : effectivePage * activePageSize + 1;
  const endItem = Math.min((effectivePage + 1) * activePageSize, totalRows);
  const allVisibleSelected = filtered.length > 0 && filtered.every((item) => selectedIds.includes(item.id));

  const renderSortableHeader = (field: EnqSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="p-3.5">
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring rounded px-1 -mx-1 motion-safe:transition-colors"
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} className="text-primary-text font-bold shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} className="text-primary-text font-bold shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown size={14} className="text-text-secondary opacity-50 group-hover:opacity-100 motion-safe:transition-colors shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  const openDetails = (id: string) => router.push(MANAGER_MEMBERS_ENQUIRIES_ROUTES.DETAIL(id));

  const handleRowKeyDown = (e: KeyboardEvent<HTMLTableRowElement>, id: string) => {
    if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openDetails(id);
    }
  };

  const handleQuickConvert = (e: MouseEvent, enq?: ManagerMembersEnquiriesEnquiry) => {
    e.stopPropagation();
    if (enq) {
      router.push(MANAGER_MEMBERS_ENQUIRIES_ROUTES.ADMISSION_CONVERSION(enq.id));
      return;
    }
    router.push(MANAGER_MEMBERS_ENQUIRIES_ROUTES.ADMISSION_CONVERSION());
  };

  const handleSendWhatsApp = (e: MouseEvent, enq: ManagerMembersEnquiriesEnquiry) => {
    e.stopPropagation();
    if (onQuickWhatsApp) {
      onQuickWhatsApp(enq);
      return;
    }
    const url = getManagerEnquiriesDemoPassWhatsAppUrl(enq);
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) win.opener = null;
  };

  const renderShiftBadge = (shift: string) => (
    <ManagerMembersEnquiriesShiftBadge shift={shift} shiftLabels={shiftLabels} />
  );

  const renderStatusBadge = (status: ManagerMembersEnquiriesEnquiryStatus, lostReason?: string) => (
    <span className="inline-flex items-center">
      <ManagerMembersEnquiriesStatusBadge status={status} statusLabels={statusLabels} lostReason={lostReason} />
      {status !== 'Lost' && lostReason && (
        <span className="sr-only">{lostReason}</span>
      )}
    </span>
  );

  return (
    <>
      <div className="menq-surface-card rounded-2xl border backdrop-blur-md overflow-hidden shadow-xl">
      {/* Mobile Card List View */}
      <ManagerMembersEnquiriesMobileCards
        paginated={paginated}
        effectivePage={effectivePage}
        pageSize={pageSize}
        selectedIds={selectedIds}
        onToggleSelectOne={onToggleSelectOne}
        onOpenDetails={openDetails}
        onQuickConvert={(e, enq) => handleQuickConvert(e, enq)}
        onSendWhatsApp={handleSendWhatsApp}
        onMarkLost={(enq) => setLostModalEnquiry(enq)}
        shiftLabels={shiftLabels}
        statusLabels={statusLabels}
        locale={locale}
      />

      {/* Desktop Responsive Table View */}
      <div className="w-full crm-table-wrap overflow-x-auto">
        <table className="crm-table w-full text-left border-collapse">
          <thead>
            <tr className="menq-table-head-row border-b text-primary-text text-xs uppercase font-bold tracking-wider">
              {onToggleSelectOne && (
                <th scope="col" className="p-3.5 w-10">
                  <input id="man-members-enquiries-table-select-all-visible-enquiries" name="man-members-enquiries-table-select-all-visible-enquiries"
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={() => onToggleSelectAll?.()}
                    aria-label="Select all visible enquiries"
                    className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
                  />
                </th>
              )}
              <th className="p-3.5 w-14 text-xs font-bold uppercase tracking-wider text-text-secondary whitespace-nowrap">
                Sr. No.
              </th>
              {renderSortableHeader('name', tManagerUi('name'))}
              {renderSortableHeader('phone', tManagerUi('phone'))}
              {renderSortableHeader('shift', tManagerUi('shift'))}
              {renderSortableHeader('status', tManagerUi('status'))}
              {renderSortableHeader('handledBy', tManagerUi('handled_by'))}
              {renderSortableHeader('addedDate', tManagerUi('date_added'))}
              <th className="p-3.5 text-xs font-bold uppercase tracking-wider text-text-secondary">{tManagerUi('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((enq, idx) => (
              <ManagerMembersEnquiriesDesktopRow
                key={enq.id}
                enq={enq}
                srNo={effectivePage * activePageSize + idx + 1}
                locale={locale}
                tManagerUi={tManagerUi}
                shiftBadge={renderShiftBadge(enq.shift)}
                statusBadge={renderStatusBadge(enq.status, enq.lostReason)}
                isSelected={selectedIds.includes(enq.id)}
                onToggleSelectOne={onToggleSelectOne}
                onOpenDetails={openDetails}
                onKeyDown={handleRowKeyDown}
                onSendWhatsApp={handleSendWhatsApp}
                onQuickConvert={handleQuickConvert}
                onMarkLost={setLostModalEnquiry}
              />
            ))}
          </tbody>
        </table>
      </div>

      <ManagerMembersEnquiriesTablePagination
        startItem={startItem}
        endItem={endItem}
        totalRows={totalRows}
        pageSize={activePageSize}
        effectivePage={effectivePage}
        pageCount={pageCount}
        onPageSizeChange={(newSize) => {
          if (isServerPaginated) {
            onServerPageSizeChange(newSize);
            onServerPageChange(1);
          } else {
            setPageSize(newSize);
            setPage(0);
          }
        }}
        onPageChange={(nextPage) => {
          if (isServerPaginated) {
            onServerPageChange(nextPage + 1);
          } else {
            setPage(nextPage);
          }
        }}
      />
    </div>

    <ManagerMembersEnquiriesLostReasonModal isOpen={Boolean(lostModalEnquiry)} onClose={() => setLostModalEnquiry(null)} enquiry={lostModalEnquiry} onConfirm={(reason, notes) => { if (lostModalEnquiry && onMarkLost) onMarkLost(lostModalEnquiry.id, reason, notes); }} />
    </>
  );
}

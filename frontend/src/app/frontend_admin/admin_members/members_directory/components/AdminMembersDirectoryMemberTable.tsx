'use client';
// RESPONSIBILITY: AdminMembersMemberTable component owned by admin_members.

import { AdminMembersDirectoryAvatar } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryAvatar';
import AdminMembersDirectoryMemberMobileCards from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryMemberMobileCards';
import { AdminMembersDirectoryMemberTableToolbar } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryMemberTableToolbar';
import { AdminMembersDirectoryTablePagination } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryTablePagination';
import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import type { AdminMembersMemberTableProps } from '@/app/frontend_admin/admin_members/members_directory/types/AdminMembersDirectoryComponentTypes';
import {
  downloadAdminMembersDemoCsv,
  downloadAdminMembersDemoExcel,
  formatAdminMembersDate,
} from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectorySpreadsheet';
import { printAdminMembersRoster } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryRosterPrint';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { displayValue } from '@/lib/display_value';
import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Mail, MessageSquare, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

const STATUS_TRANSLATION_KEYS = {
  Active: 'STATUS_ACTIVE',
  Expired: 'STATUS_EXPIRED',
  Suspended: 'STATUS_SUSPENDED',
  Blocked: 'STATUS_BLOCKED',
} as const;

export default function AdminMembersMemberTable({
  members,
  filterStatus,
  onSelectMember,
  onAction,
  onDeleteMember,
  canMutate = true,
  selectedIds = [],
  onToggleSelectOne,
  onToggleSelectAll,
  onQuickWhatsApp,
  onFilteredIdsChange,
}: AdminMembersMemberTableProps) {
  const t = useTranslations('ADMIN_MEMBERS');
  const locale = useLocale();
  type MemberSortField = 'name' | 'phone' | 'plan' | 'seat' | 'expiryDate' | 'status';
  const [sortField, setSortField] = useState<MemberSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useAdminApplicationInfrastructureUrlQueryState<number>('page', 0);
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [planFilter, setPlanFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('plan', 'all');
  const [feeFilter, setFeeFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | 'Paid' | 'Due'>('fee', 'all', {
    validValues: ['all', 'Paid', 'Due'],
  });
  const [shiftFilter, setShiftFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('shift', 'all');

  const availablePlans = useMemo(() => Array.from(new Set(members.map((m) => m.plan).filter(Boolean))), [members]);
  const availableShifts = useMemo(() => Array.from(new Set(members.map((m) => m.shift).filter((s): s is string => Boolean(s)))), [members]);

  const toggleSort = (field: MemberSortField) => {
    setPage(0);
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

  const filteredMembers = useMemo(
    () => members.filter((member) => !filterStatus || member.status === filterStatus),
    [filterStatus, members],
  );

  const searchedMembers = useMemo(() => {
    let result = filteredMembers;
    if (planFilter !== 'all') result = result.filter((m) => m.plan.toLowerCase().includes(planFilter.toLowerCase()));
    if (feeFilter !== 'all') result = result.filter((m) => m.feeStatus === feeFilter);
    if (shiftFilter !== 'all') result = result.filter((m) => (m.shift || '').toLowerCase() === shiftFilter.toLowerCase());
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          Boolean(m.email && m.email.toLowerCase().includes(q)) ||
          Boolean(m.phone && m.phone.toLowerCase().includes(q)) ||
          Boolean(m.seat && m.seat.toLowerCase().includes(q)) ||
          Boolean(m.shift && m.shift.toLowerCase().includes(q)) ||
          Boolean(m.locker && m.locker.toLowerCase().includes(q)) ||
          Boolean(m.branch && m.branch.toLowerCase().includes(q)) ||
          m.plan.toLowerCase().includes(q),
      );
    }
    return result;
  }, [filteredMembers, planFilter, feeFilter, shiftFilter, searchQuery]);

  const filteredIdsKey = useMemo(() => searchedMembers.map((m) => m.id).join('|'), [searchedMembers]);
  const lastFilteredKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!onFilteredIdsChange || lastFilteredKeyRef.current === filteredIdsKey) return;
    lastFilteredKeyRef.current = filteredIdsKey;
    onFilteredIdsChange(searchedMembers.map((m) => m.id));
  }, [filteredIdsKey, onFilteredIdsChange, searchedMembers]);
  const sortedMembers = useMemo(() => {
    if (!sortField) return searchedMembers;
    return [...searchedMembers].sort((a, b) => {
      const aVal = a[sortField] ?? '';
      const bVal = b[sortField] ?? '';
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      return 0;
    });
  }, [searchedMembers, sortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(sortedMembers.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visibleMembers = sortedMembers.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const statusLabel = (status: AdminMembersMember['status']) => t(STATUS_TRANSLATION_KEYS[status] ?? 'STATUS_UNKNOWN');
  const expiryLabel = (date: string) => formatAdminMembersDate(date, locale, t('UNKNOWN_DATE'));

  const renderSortableHeader = (field: MemberSortField, label: string, extraClass = '') => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className={`px-4 py-3 whitespace-nowrap ${extraClass}`}>
        <button type="button" onClick={() => toggleSort(field)} className="group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1" aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}>
          <span>{label}</span>
          {isActive ? (sortDirection === 'asc' ? <ArrowUp className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" /> : <ArrowDown className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />) : <ArrowUpDown className="text-text-secondary opacity-60 group-hover:opacity-100 group-hover:text-primary-text motion-safe:transition-opacity shrink-0" size={14} aria-hidden="true" />}
        </button>
      </th>
    );
  };

  const getStatusBadge = (status: AdminMembersMember['status']) => {
    switch (status) {
      case 'Active': return 'border border-success bg-success-bg text-success-text';
      case 'Expired': return 'border border-danger bg-danger-bg text-danger-text';
      case 'Suspended': return 'border border-warning bg-warning-bg text-warning-text';
      case 'Blocked': return 'border border-danger bg-danger-bg text-danger-text';
      default: return 'border border-border bg-surface-highlight text-text-secondary';
    }
  };

  if (filteredMembers.length === 0) {
    return <div className="p-8 text-center text-text-secondary" role="status">{t('TABLE_EMPTY')}</div>;
  }

  const handleExportCsv = () => {
    if (searchedMembers.length === 0) { toast.info('No members available to export.', { id: 'admin-members-table-export-empty' }); return; }
    downloadAdminMembersDemoCsv(searchedMembers, 'smart-library-members.csv');
    toast.success(`Exported ${searchedMembers.length} member(s) to CSV`, { id: 'admin-members-table-export-csv' });
  };
  const handleExportExcel = () => {
    if (searchedMembers.length === 0) { toast.info('No members available to export.', { id: 'admin-members-table-export-empty' }); return; }
    downloadAdminMembersDemoExcel(searchedMembers, 'smart-library-members.xls');
    toast.success(`Exported ${searchedMembers.length} member(s) to Excel (.xls)`, { id: 'admin-members-table-export-excel' });
  };
  const handlePrint = () => {
    if (searchedMembers.length === 0) { toast.info('No members available to print.', { id: 'admin-members-table-print-empty' }); return; }
    printAdminMembersRoster(searchedMembers, 'Member Directory Roster');
    toast.success(`Prepared ${searchedMembers.length} member(s) for printing`, { id: 'admin-members-table-print-ok' });
  };

  const resetAllFilters = () => { setSearchQuery(''); setPlanFilter('all'); setShiftFilter('all'); setFeeFilter('all'); setPage(0); };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <AdminMembersDirectoryMemberTableToolbar
        searchQuery={searchQuery}
        onSearchChange={(q) => { setSearchQuery(q); setPage(0); }}
        planFilter={planFilter}
        onPlanFilterChange={(p) => { setPlanFilter(p); setPage(0); }}
        availablePlans={availablePlans}
        shiftFilter={shiftFilter}
        onShiftFilterChange={(s) => { setShiftFilter(s); setPage(0); }}
        availableShifts={availableShifts}
        feeFilter={feeFilter}
        onFeeFilterChange={(f) => { setFeeFilter(f); setPage(0); }}
        isFilterActive={Boolean(searchQuery || planFilter !== 'all' || feeFilter !== 'all' || shiftFilter !== 'all')}
        onResetFilters={resetAllFilters}
        onExportCsv={handleExportCsv}
        onExportExcel={handleExportExcel}
        onPrint={handlePrint}
        matchedCount={searchedMembers.length}
        totalCount={filteredMembers.length}
      />

      {searchedMembers.length === 0 ? (
        <div className="p-8 text-center text-text-secondary space-y-3" role="status">
          <p className="text-sm text-text-primary">No members found matching your search or filters.</p>
          <button type="button" onClick={resetAllFilters} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
            <RotateCcw size={12} className="text-danger-text" aria-hidden="true" /> Clear Search & Filters
          </button>
        </div>
      ) : (
        <>
          <div className="w-full hidden overflow-x-auto md:block">
            <table className="w-full text-start text-sm">
              <thead className="bg-surface-highlight uppercase text-xs font-semibold text-text-secondary border-b border-border tracking-wider">
                <tr>
                  {onToggleSelectAll && (
                    <th scope="col" className="w-10 px-4 py-3">
                      <input
                        id="admin-dir-select-all"
                        name="selectAllMembers"
                        type="checkbox"
                        className="h-4 w-4 rounded border-border bg-input text-primary-text focus:ring-2 focus:ring-primary"
                        checked={searchedMembers.length > 0 && searchedMembers.every((m) => selectedIds.includes(m.id))}
                        onChange={onToggleSelectAll}
                        aria-label={t('SELECT_ALL_MEMBERS')}
                      />
                    </th>
                  )}
                  {renderSortableHeader('name', t('TABLE_MEMBER'))}
                  {renderSortableHeader('phone', t('TABLE_CONTACT'))}
                  {renderSortableHeader('plan', t('TABLE_PLAN'))}
                  {renderSortableHeader('seat', 'Seat')}
                  {renderSortableHeader('expiryDate', t('TABLE_EXPIRY'))}
                  {renderSortableHeader('status', t('TABLE_STATUS'))}
                  <th scope="col" className="sticky end-0 z-10 border-s border-border bg-surface-highlight px-4 py-3 text-end">{t('TABLE_ACTIONS')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleMembers.map((member) => (
                  <tr key={member.id} className="group hover:bg-surface-hover motion-safe:transition-colors h-14">
                    {onToggleSelectAll && (
                      <td className="w-10 px-4 py-3">
                        <input
                          id={`admin-dir-select-${member.id}`}
                          name={`selectMember_${member.id}`}
                          type="checkbox"
                          className="h-4 w-4 rounded border-border bg-input text-primary-text focus:ring-2 focus:ring-primary"
                          checked={selectedIds.includes(member.id)}
                          onChange={() => onToggleSelectOne?.(member.id)}
                          aria-label={t('SELECT_MEMBER', { name: member.name })}
                        />
                      </td>
                    )}
                    <th scope="row" className="px-4 py-3 font-medium text-text-primary">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl border border-border-focus bg-primary-subtle overflow-hidden flex items-center justify-center shrink-0 font-bold text-xs text-primary-text">
                          <AdminMembersDirectoryAvatar photoUrl={member.photoUrl} name={member.name} sizePx={32} className="w-8 h-8 flex items-center justify-center" />
                        </div>
                        <div>
                          <button type="button" className="underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-semibold text-text-primary hover:text-primary-text motion-safe:transition-colors text-start block" onClick={() => onSelectMember(member)}>
                            {displayValue(member.name)}
                          </button>
                          <span className="block text-xs font-mono text-text-secondary">{displayValue(member.memberCode ?? member.id)}</span>
                        </div>
                      </div>
                    </th>
                    <td className="px-4 py-3 text-text-primary text-xs font-mono">
                      <span className="block">{displayValue(member.email || member.phone)}</span>
                      {member.email && member.phone ? <span className="block text-text-secondary">{member.phone}</span> : null}
                    </td>
                    <td className="px-4 py-3 text-text-primary font-medium">{displayValue(member.plan)}</td>
                    <td className="px-4 py-3 text-text-primary font-medium">{member.seat ? `Seat ${member.seat}` : '—'}</td>
                    <td className="px-4 py-3 text-text-secondary">{expiryLabel(member.expiryDate)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadge(member.status)}`}>{statusLabel(member.status)}</span>
                        {member.feeStatus && member.feeStatus.toUpperCase() !== 'PAID' ? <span className="inline-flex items-center rounded-full border border-warning bg-warning-bg px-2 py-0.5 text-[11px] font-semibold text-warning-text">{member.feeStatus}</span> : null}
                      </div>
                    </td>
                    <td className="sticky end-0 z-10 border-s border-border bg-card group-hover:bg-surface-hover px-4 py-3 motion-safe:transition-colors">
                      <div className="relative flex justify-end gap-1.5">
                        {member.email && (
                          <a href={`mailto:${member.email}?subject=${encodeURIComponent('Library Notice')}&body=${encodeURIComponent(`Dear ${member.name},\n\n`)}`} className="min-h-11 min-w-11 rounded-lg border border-border bg-purple-bg text-purple-text hover:opacity-90 inline-flex items-center justify-center motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title={`Email ${member.name}`} aria-label={`Email ${member.name}`}><Mail size={15} strokeWidth={2} aria-hidden="true" /></a>
                        )}
                        <button type="button" className="min-h-11 min-w-11 rounded-lg border border-info bg-info-bg text-info-text hover:opacity-90 inline-flex items-center justify-center motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" aria-label={t('ACTION_VIEW_MEMBER', { name: member.name })} title="View member details" onClick={() => onSelectMember(member)}><Eye size={17} strokeWidth={2} aria-hidden="true" /></button>
                        <button type="button" className="min-h-11 min-w-11 rounded-lg border border-border bg-surface-highlight text-text-primary hover:bg-surface-hover inline-flex items-center justify-center motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" aria-label={`${t('ACTION_EDIT_MEMBER')} ${member.name}`} title={canMutate ? t('ACTION_EDIT_MEMBER') : t('ACTION_EDIT_API_REQUIRED')} onClick={() => onAction('edit', member)}><Pencil size={15} strokeWidth={2} aria-hidden="true" /></button>
                        <button
                          type="button"
                          className="min-h-11 min-w-11 rounded-lg border border-success bg-success-bg text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring inline-flex items-center justify-center motion-safe:transition-opacity cursor-pointer"
                          title="Chat on WhatsApp"
                          aria-label={`Chat with ${member.name} on WhatsApp`}
                          onClick={() => {
                            if (onQuickWhatsApp) { onQuickWhatsApp(member); return; }
                            const digits = (member.phone || '').replace(/\D/g, '');
                            const clean = digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
                            const phone = clean.length === 10 ? `91${clean}` : clean;
                            if (!phone || phone.length < 7) { toast.error(t('WHATSAPP_PHONE_MISSING'), { id: 'admin-members-whatsapp-no-phone' }); return; }
                            const message = `Hello ${member.name}, greetings from Library admin!`;
                            const popup = window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
                            if (popup) popup.opener = null;
                            recordAdminManualWhatsappDispatch({ recipientPhone: phone, messageContent: message, messageType: 'member_direct', memberId: member.id, branchId: member.branchId });
                          }}
                        ><MessageSquare size={17} strokeWidth={2} aria-hidden="true" /></button>
                        {onDeleteMember && <button type="button" className="min-h-11 min-w-11 rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring inline-flex items-center justify-center motion-safe:transition-opacity cursor-pointer" title={`Delete ${member.name}`} aria-label={`Delete ${member.name}`} onClick={() => onDeleteMember(member)}><Trash2 size={15} strokeWidth={2} aria-hidden="true" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminMembersDirectoryMemberMobileCards visibleMembers={visibleMembers} selectedIds={selectedIds} onToggleSelectOne={onToggleSelectOne} onSelectMember={onSelectMember} onAction={onAction} onDeleteMember={onDeleteMember} canMutate={canMutate} statusLabel={statusLabel} expiryLabel={expiryLabel} />
        </>
      )}

      {filteredMembers.length > 0 && (
        <AdminMembersDirectoryTablePagination currentPage={currentPage} pageSize={pageSize} pageCount={pageCount} totalCount={sortedMembers.length} onPageSizeChange={(size) => { setPageSize(size); setPage(0); }} onPageChange={setPage} />
      )}
    </div>
  );
}

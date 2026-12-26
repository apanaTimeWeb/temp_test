'use client';
// RESPONSIBILITY: AdminMembersDirectoryDataToolsView component owned by admin_members.

import {
  ADMIN_MEMBERS_EXPORT_STATUS_OPTIONS,
} from '@/app/frontend_admin/admin_members/members_directory/constants/admin_members_directory.constants';
import type {
  AdminMembersDirectoryDataToolsViewProps,
  AdminMembersExportStatusFilter,
} from '@/app/frontend_admin/admin_members/members_directory/types/AdminMembersDirectoryComponentTypes';
import { printAdminMembersRoster } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryRosterPrint';
import {
  downloadAdminMembersDemoCsv,
  downloadAdminMembersDemoExcel,
  formatAdminMembersDate,
} from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectorySpreadsheet';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { DownloadCloud, FileSpreadsheet, FileText, Filter, Printer, Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { toast } from '@/lib/toast';

export default function AdminMembersDirectoryDataToolsView({ mode, members }: AdminMembersDirectoryDataToolsViewProps) {
  const t = useTranslations('ADMIN_MEMBERS');
  const locale = useLocale();
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('search', '');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<AdminMembersExportStatusFilter>('statusFilter', 'all', { validValues: ['all', 'Active', 'Expired', 'Suspended', 'Blocked'] });
  const [planFilter, setPlanFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('planFilter', 'all');
  const dynamicPlanOptions = useMemo(
    () => Array.from(new Set(members.map((m) => String(m.plan ?? '').trim()).filter((p) => Boolean(p) && p !== '—'))).sort((a, b) => a.localeCompare(b)),
    [members],
  );

  const documents = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list: Array<{ id: string; memberId: string; memberLabel: string; type: string; date: string; fileName?: string; number?: string }> = [];
    for (const member of members) {
      for (const [idx, doc] of (member.documents ?? []).entries()) {
        const entry = {
          id: doc.id ?? `${member.id}-${idx}`,
          memberId: member.id,
          memberLabel: member.name,
          type: doc.type,
          date: doc.date || member.joinDate || '',
          fileName: doc.fileName,
          number: doc.number,
        };
        if (
          !query ||
          entry.memberId.toLowerCase().includes(query) ||
          entry.memberLabel.toLowerCase().includes(query) ||
          entry.type.toLowerCase().includes(query)
        ) {
          list.push(entry);
        }
      }
    }
    return list;
  }, [members, search]);
  const filteredMembers = useMemo(
    () => members.filter((member) => (statusFilter === 'all' || member.status === statusFilter) && (planFilter === 'all' || member.plan.trim().toLowerCase() === planFilter.trim().toLowerCase())),
    [members, planFilter, statusFilter],
  );

  const exportCsv = () => {
    if (!filteredMembers.length) { toast.info(t('EXPORT_NO_MATCH'), { id: 'admin_members-members_directory-components-AdminMembersDirectoryExportPanel-toast-31-1' }); return; }
    downloadAdminMembersDemoCsv(filteredMembers);
    toast.success(t('EXPORT_SUCCESS', { count: filteredMembers.length }), { id: 'admin_members-members_directory-components-AdminMembersDirectoryExportPanel-toast-35-2' });
  };
  const exportExcel = () => {
    if (!filteredMembers.length) { toast.info(t('EXPORT_NO_MATCH'), { id: 'admin_members-export-excel-empty' }); return; }
    downloadAdminMembersDemoExcel(filteredMembers);
    toast.success(`Exported ${filteredMembers.length} member records to Excel (.xls).`, { id: 'admin_members-export-excel-success' });
  };
  const printRoster = () => {
    if (!filteredMembers.length) { toast.info(t('EXPORT_NO_MATCH'), { id: 'admin_members-print-empty' }); return; }
    printAdminMembersRoster(filteredMembers);
  };
  const handleDownloadDoc = (doc: { id: string; memberId: string; memberLabel: string; type: string; date: string }) => {
    const content = `SMART LIBRARY - STUDENT DOCUMENT VERIFICATION RECORD
=====================================================
Document Record ID : DOC-${doc.memberId}-${Date.now().toString().slice(-4)}
Member ID          : ${doc.memberId}
Student Name       : ${doc.memberLabel}
Document Type      : ${doc.type}
Verification Date  : ${doc.date}
Verification Status: RECORDED (METADATA ONLY)
Issuing Authority  : Central Administration, Smart Library Operations
Verification Ref   : REF-${crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}

Note: This digital record confirms the student's identity and membership eligibility for library desk allotment.
=====================================================
Smart Library Management System - Confidential Admin Export`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${doc.memberId}_${doc.type.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${doc.type} for ${doc.memberLabel}`, { id: 'admin_members-download-doc' });
  };

  if (mode === 'documents') {
    const formatDate = (date: string) => formatAdminMembersDate(date, locale, t('UNKNOWN_DATE'));
    return (
      <section className="admin-card space-y-4 p-5" aria-labelledby="admin-members-documents-title">
        <div className="flex items-center gap-2.5">
          <FileText size={20} className="text-purple-text" aria-hidden="true" />
          <h2 id="admin-members-documents-title" className="text-base font-semibold text-text-primary">{t('DOCUMENTS_TITLE')}</h2>
        </div>
        <div className="space-y-1">
          <label htmlFor="admin-members-document-search" className="admin-label flex items-center gap-1.5">
            <Search size={14} className="text-info-text" aria-hidden="true" />
            <span>{t('DOCUMENTS_SEARCH_LABEL')}</span>
          </label>
          <div className="relative">
            <Search size={15} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-info-text pointer-events-none" aria-hidden="true" />
            <input maxLength={100} id="admin-members-document-search" type="search" className="admin-input ps-10" placeholder={t('DOCUMENTS_SEARCH_PLACEHOLDER')} value={search} onChange={(event) => setSearch(event.target.value)} aria-controls="admin-members-document-results" />
          </div>
        </div>
        <div id="admin-members-document-results" className="divide-y divide-border">
          {documents.length === 0 ? (
            <p role="status" className="p-4 text-text-secondary">{t('DOCUMENTS_NO_MATCHES')}</p>
          ) : (
            documents.map((doc) => (
              <div key={doc.id} className="flex flex-wrap items-center gap-3 py-3">
                <FileText size={18} className="text-purple-text shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-text-primary">{doc.type}</p>
                  <p className="text-sm text-text-secondary">{doc.memberLabel} · {formatDate(doc.date)}</p>
                </div>
                <button type="button" onClick={() => handleDownloadDoc(doc)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-purple-bg px-3 py-2 text-xs font-semibold text-purple-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card" title={`Download verified ${doc.type}`}>
                  <DownloadCloud size={14} aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            ))
          )}
        </div>
        <p className="text-sm text-warning-text" role="status">{t('DOCUMENTS_SAMPLE_NOTICE')}</p>
      </section>
    );
  }

  return (
    <section className="admin-card space-y-5 p-5" aria-labelledby="admin-members-export-title">
      <div className="flex items-center gap-3">
        <DownloadCloud size={22} className="text-info-text" aria-hidden="true" />
        <div>
          <h2 id="admin-members-export-title" className="text-base font-semibold text-text-primary">{t('EXPORT_TITLE')}</h2>
          <p className="text-sm text-text-secondary">Export directory records matching your selected status and plan filters.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="admin-label flex items-center gap-1.5" htmlFor="admin-members-export-status">
            <Filter size={13} className="text-success-text" aria-hidden="true" />
            <span>{t('EXPORT_FILTER_STATUS')}</span>
          </label>
          <select id="admin-members-export-status" className="admin-input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
            {ADMIN_MEMBERS_EXPORT_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{t(option.labelKey)}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="admin-label flex items-center gap-1.5" htmlFor="admin-members-export-plan">
            <span>{t('EXPORT_FILTER_PLAN')}</span>
          </label>
          <select id="admin-members-export-plan" className="admin-input" value={planFilter} onChange={(event) => setPlanFilter(event.target.value)}>
            <option value="all">{t('EXPORT_PLAN_ALL')}</option>
            {dynamicPlanOptions.map((planName) => <option key={planName} value={planName}>{planName}</option>)}
          </select>
        </div>
      </div>
      <p className="text-sm text-text-secondary" role="status" aria-live="polite">{t('EXPORT_MATCH_COUNT', { count: filteredMembers.length })}</p>
      <div className="flex flex-wrap gap-3 border-t border-border pt-4">
        <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-info bg-info-bg px-4 py-2 text-xs font-semibold text-info-text hover:opacity-90 motion-safe:transition-opacity shadow-card min-h-11" aria-label={t('EXPORT_CSV')} onClick={exportCsv}>
          <DownloadCloud size={16} aria-hidden="true" /> <span>Export CSV</span>
        </button>
        <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-success bg-success-bg px-4 py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-opacity shadow-card min-h-11" onClick={exportExcel}>
          <FileSpreadsheet size={16} aria-hidden="true" /> <span>Export Excel (.xls)</span>
        </button>
        <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-border-focus bg-primary-subtle px-4 py-2 text-xs font-semibold text-primary-text hover:opacity-90 motion-safe:transition-opacity shadow-card min-h-11" onClick={printRoster}>
          <Printer size={16} aria-hidden="true" /> <span>Print Roster</span>
        </button>
      </div>
    </section>
  );
}

export { AdminMembersDirectoryDataToolsView };

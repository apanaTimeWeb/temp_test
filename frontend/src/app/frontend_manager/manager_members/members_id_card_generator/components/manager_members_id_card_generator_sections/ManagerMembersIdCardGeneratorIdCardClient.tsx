'use client';
// RESPONSIBILITY: Orchestrate the client-side view and local interactions for components. It does not own backend persistence or cross-feature business logic.
import { ManagerMembersIdCardGeneratorEmptyState } from '@/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_empty_states/ManagerMembersIdCardGeneratorEmptyState';
import { ManagerMembersIdCardBulkDispatchModal } from '@/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardBulkDispatchModal';
import { ManagerMembersIdCardPaginationBar, ManagerMembersIdCardThemedCard, resolveIdCardPlanTheme, type IdCardPlanTheme } from '@/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorCardRenderer';
import type { IdCardData, IdCardSide } from '@/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCard';
import { MANAGER_STUDENT_STATUS_ACTIVE, MANAGER_STUDENT_STATUS_BLOCKED, MANAGER_STUDENT_STATUS_INACTIVE, MANAGER_STUDENT_STATUS_PENDING, MANAGER_STUDENT_STATUS_SUSPENDED, MANAGER_STUDENT_STATUSES } from '@/app/frontend_manager/manager_members/members_id_card_generator/constants/ManagerMembersIdCardGeneratorConstants';
import { useManagerIdCardGenerator, useSelectedIdCardWifiPassword } from '@/app/frontend_manager/manager_members/members_id_card_generator/hooks/useManagerMembersIdCardGenerator';
import { useManagerIdCardGeneratorFormatting } from '@/app/frontend_manager/manager_members/members_id_card_generator/hooks/useManagerMembersIdCardGeneratorFormatting';
import type { ManagerStudent } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorTypes';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { buildIdCardWhatsAppMessage, normalizeIdCardWhatsAppPhone } from '@/app/frontend_manager/manager_members/members_id_card_generator/utils/ManagerMembersIdCardWhatsApp';
import { extractIdCardErrorMeta, resolveIdCardErrorKey, resolveSafeIdCardErrorMessage } from '@/app/frontend_manager/manager_members/members_id_card_generator/utils/ManagerMembersIdCardGeneratorCurrencyFormatting';
import { logger } from '@/lib/logger';
import { MANAGER_MEMBERS_ID_CARD_GENERATOR_API } from '@/app/frontend_manager/manager_members/members_id_card_generator/config/manager_members_id_card_generator.url_config';
import { apiFetch } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import {
  MultiSelectDropdown,
  splitIndividualFilterTokens,
} from '@/components/ui/select/MultiSelectDropdown';
import { getCurrentUser } from '@/lib/auth';
import { CheckCircle2, IdCard, Loader2, MessageSquare, Printer, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import React, { Fragment, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { toast } from '@/lib/toast';

export type { IdCardPlanTheme };

export function ManagerMembersIdCardGeneratorIdCardClient() {
  const tManagerUi = useTranslations('manager.manager_id_card_generator.ui');
  const tErrors = useTranslations('manager.manager_id_card_generator.errors');
  const { formatDate } = useManagerIdCardGeneratorFormatting();
  const tenantScope = useMemo(() => { const u = getCurrentUser('manager'); return { tenantId: u?.tenantId ?? u?.libraryId ?? null, branchId: u?.branchId ?? null, userId: u?.id ?? null }; }, []);
  const { data: students = [], isPending, isError, error, isFetching, refetch, recordPrintForTarget, isRecordingPrint } = useManagerIdCardGenerator(tenantScope);
  const router = useRouter(), pathname = usePathname(), searchParams = useSearchParams();
  const requestedId = searchParams.get('id')?.trim() ?? '';
  const [selectedId, setSelectedId] = useState(requestedId), [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>([]), [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [cardSide, setCardSide] = useState<IdCardSide>('front'), [previewScale, setPreviewScale] = useState<'100' | '133' | '150'>('133'), [printTargets, setPrintTargets] = useState<ManagerStudent[] | null>(null);
  useEffect(() => {
    const clearPrint = () => setPrintTargets(null);
    window.addEventListener('afterprint', clearPrint);
    return () => window.removeEventListener('afterprint', clearPrint);
  }, []);
  useEffect(() => {
    if (requestedId) setSelectedId(requestedId);
    else if (students.length > 0) setSelectedId((current) => current || students[0].smartId);
  }, [requestedId, students]);

  const selectStudent = (smartId: string) => {
    setSelectedId(smartId);
    const params = new URLSearchParams(searchParams.toString());
    params.set('id', smartId);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const [search, setSearch] = useState(''); const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [shiftFilters, setShiftFilters] = useState<string[]>([]); const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(0); const pageSize = 6;
  useEffect(() => { const timeout = window.setTimeout(() => { setDebouncedSearch(search); setPage(0); }, 300); return () => window.clearTimeout(timeout); }, [search]);
  const shiftsQuery = useQuery({
    queryKey: ['manager', 'id_cards', 'shifts', tenantScope.tenantId ?? 'default', tenantScope.branchId ?? 'all'],
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiFetch<Array<{ id: string; name: string }>>(MANAGER_MEMBERS_ID_CARD_GENERATOR_API.SHIFTS, { method: 'GET' });
      if (!res.success) { logger.warn('ID card shift filter options fetch failed', { statusCode: res.statusCode, errorCode: res.errorCode }); return []; }
      return Array.isArray(res.data) ? res.data : [];
    },
  });
  const shiftOptions = useMemo(() => {
    const apiNames = splitIndividualFilterTokens((shiftsQuery.data ?? []).map((sh) => sh.name));
    if (apiNames.length > 0) return apiNames.sort((a, b) => a.localeCompare(b));
    return splitIndividualFilterTokens(students.map((s) => s.shift)).sort((a, b) => a.localeCompare(b));
  }, [shiftsQuery.data, students]);
  const shiftLabels: Record<string, string> = useMemo(() => ({ Morning: tManagerUi('shift_morning'), Afternoon: tManagerUi('shift_afternoon'), Evening: tManagerUi('shift_evening'), Night: tManagerUi('shift_night'), 'Full Day': tManagerUi('shift_full_day') }), [tManagerUi]);

  const filtered = useMemo(() => {
    const value = debouncedSearch.trim().toLowerCase();
    const selectedSet = new Set(shiftFilters.map((s) => s.trim().toLowerCase()));
    return students.filter((s) => {
      const okQ = !value || s.name.toLowerCase().includes(value) || s.smartId.toLowerCase().includes(value) || s.phone.toLowerCase().includes(value);
      const shiftTokens = splitIndividualFilterTokens([s.shift]).map((tok) => tok.toLowerCase());
      const okSh = selectedSet.size === 0 || shiftTokens.some((tok) => selectedSet.has(tok));
      const okSt = statusFilter === 'All' || s.status === statusFilter;
      return okQ && okSh && okSt;
    });
  }, [students, debouncedSearch, shiftFilters, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const effectivePage = Math.min(page, totalPages - 1);
  const paginatedStudents = useMemo(() => filtered.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize), [filtered, effectivePage, pageSize]);
  const selected = useMemo(() => students.find((student) => student.smartId === selectedId), [students, selectedId]);
  const bulkStudents = useMemo(() => (bulkSelectedIds.length > 0 ? students.filter((s) => bulkSelectedIds.includes(s.smartId)) : filtered), [students, bulkSelectedIds, filtered]);
  const selectedWifiPassword = useSelectedIdCardWifiPassword(selected);

  const toggleSelectOne = (smartId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setBulkSelectedIds((prev) => (prev.includes(smartId) ? prev.filter((id) => id !== smartId) : [...prev, smartId]));
  };

  const getStudentCardData = useMemo(() => (s: ManagerStudent): IdCardData => ({
    name: s.name, smartId: s.smartId, phone: s.phone, shift: s.shift, seat: s.seat, locker: s.locker || '',
    plan: s.plan, status: s.status, joinDate: formatDate(s.joined), expiryDate: s.expiryDate ? formatDate(s.expiryDate) : undefined,
    branch: s.branch || '', brandName: s.brandName, qrPayload: s.qrPayload, cardStatus: s.cardStatus,
    avatar: s.avatar, college: s.college,
    wifiSsid: s.wifiSsid, wifiPassword: s.wifiPassword ?? selectedWifiPassword[s.id], emergencyPhone: s.emergencyPhone, helpdeskPhone: s.helpdeskPhone,
  }), [formatDate, selectedWifiPassword]);

  const cardData: IdCardData | null = useMemo(() => (selected ? getStudentCardData(selected) : null), [selected, getStudentCardData]);

  const handleShareWhatsApp = () => {
    if (!selected) return;
    const targetPhone = normalizeIdCardWhatsAppPhone(selected.phone);
    if (!targetPhone) { toast.error(`Valid phone number is missing for ${selected.name}.`, { id: 'idcard-share-wa-missing' }); return; }
    const user = getCurrentUser('manager');
    const orgLabel = (selected.brandName ?? '').trim() || user?.libraryName?.trim() || (selected.branch ?? '').trim() || user?.branchName?.trim() || 'Library Management';
    const rawMsg = buildIdCardWhatsAppMessage({
      name: selected.name, orgLabel, smartId: selected.smartId, branch: selected.branch || user?.branchName, shift: selected.shift, seat: selected.seat,
      locker: selected.locker, plan: selected.plan, status: selected.status, joined: selected.joined ? formatDate(selected.joined) : null,
      expiryDate: selected.expiryDate ? formatDate(selected.expiryDate) : null, helpdeskPhone: selected.helpdeskPhone,
    });
    const popup = window.open(`https://wa.me/${targetPhone}?text=${encodeURIComponent(rawMsg)}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    recordManualWhatsappDispatch({ recipientPhone: targetPhone, messageContent: rawMsg, messageType: 'id_card', memberId: selected.id });
    toast.success(`Smart ID card WhatsApp link opened for ${selected.name} (+${targetPhone})`, { id: 'idcard-share-wa' });
  };
  const getStatusLabel = (s: string) => s === MANAGER_STUDENT_STATUS_ACTIVE ? tManagerUi('status_active') : s === MANAGER_STUDENT_STATUS_SUSPENDED ? tManagerUi('status_suspended') : s === MANAGER_STUDENT_STATUS_BLOCKED ? 'Blocked' : s === MANAGER_STUDENT_STATUS_PENDING ? 'Pending' : s === MANAGER_STUDENT_STATUS_INACTIVE ? 'Inactive' : tManagerUi('status_expired');

  const handleRecordTargetsPrint = async (targets: ManagerStudent[]): Promise<ManagerStudent[]> => {
    const allowed: ManagerStudent[] = [];
    for (const target of targets) {
      const templateCode = `${resolveIdCardPlanTheme(target.plan).toUpperCase().replaceAll('-', '_')}_QR`;
      const res = await recordPrintForTarget({ memberId: target.id, cardId: target.cardId, templateCode });
      if (res.ok) allowed.push(res.wifiPassword ? { ...target, wifiPassword: res.wifiPassword } : target);
    }
    return allowed;
  };
  const preparePrintTargets = async (targets: ManagerStudent[]): Promise<boolean> => {
    const allowed = await handleRecordTargetsPrint(targets);
    if (allowed.length === 0) return false;
    flushSync(() => setPrintTargets(allowed));
    if (allowed.length < targets.length) toast.warning(`Prepared ${allowed.length} of ${targets.length} cards; ${targets.length - allowed.length} failed.`, { id: 'idcard-print-partial' });
    return true;
  };
  const handlePrintSelected = async () => {
    const targets = bulkSelectedIds.length > 1 ? bulkStudents : selected ? [selected] : [];
    if (targets.length > 0 && (await preparePrintTargets(targets))) { window.print(); setPrintTargets(null); }
  };
  const handleRecordBulkPrint = () => (bulkStudents.length === 0 ? Promise.resolve(false) : preparePrintTargets(bulkStudents));

  if (isError) { const meta = extractIdCardErrorMeta(error); const errMsg = resolveSafeIdCardErrorMessage(meta.message, meta.statusCode, meta.errorCode, tErrors(resolveIdCardErrorKey(meta.statusCode, meta.errorCode))); return <div className="mgr-page mgr-students-theme"><div className="mgr-state-card mgr-state-card-error" role="alert"><p className="mgr-state-title">{tManagerUi('unable_to_load_students')}</p><p className="mgr-state-description">{errMsg}</p><button type="button" className="mgr-btn-primary mgr-btn-sm min-h-11 mt-3 inline-flex items-center gap-1.5" onClick={() => { void refetch(); }} disabled={isFetching}>{isFetching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" /> : null}<span>{isFetching ? tManagerUi('retrying') : tManagerUi('try_again')}</span></button></div></div>; }

  const activeTheme = cardData ? resolveIdCardPlanTheme(cardData.plan) : 'monthly';
  const themeBadgeClass = activeTheme === 'quarterly' ? 'bg-warning-bg text-warning-text border border-warning' : activeTheme === 'half-yearly' ? 'bg-success-bg text-success-text border border-success' : activeTheme === 'full-year' ? 'bg-surface text-text-primary border border-border shadow-card' : 'bg-primary-subtle text-primary-text border border-border';

  return (
    <div className="mgr-page mgr-students-theme">
      <div className="mgr-page-header">
        <div>
          <h1 className="mgr-page-title">{tManagerUi('id_card_generator')}</h1>
          <p className="mgr-page-subtitle">Search, preview, and generate printable student Smart ID cards.</p>
        </div>
      </div>
      <div className="mgr-idcard-page-layout">
        <div className="mgr-card">
          <div className="mgr-card-header flex flex-wrap items-center justify-between gap-2">
            <h2 className="mgr-section-title"><IdCard size={18} strokeWidth={2} /> {tManagerUi('select_student')}</h2>
            <div className="flex flex-wrap items-center gap-2">
              {filtered.length > 0 && (
                <button type="button" onClick={() => setIsBulkModalOpen(true)} data-testid="manager-id-card-bulk-whatsapp-btn" className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-card motion-safe:transition-colors cursor-pointer" title={bulkSelectedIds.length > 0 ? `Send ID cards via WhatsApp to ${bulkStudents.length} selected students` : `Send ID cards via WhatsApp to all ${filtered.length} filtered students`}>
                  <MessageSquare size={13} /><span>Bulk WhatsApp ({bulkStudents.length})</span>
                </button>
              )}
              {selected && <span className="mgr-badge mgr-badge--success"><CheckCircle2 size={18} strokeWidth={2} /> {selected.name}</span>}
            </div>
          </div>
          <div className="mgr-card-body">
            <div className="mgr-input-icon-wrap flex-1 mb-2">
              <Search size={16} strokeWidth={2} className="mgr-input-icon" />
              <label className="sr-only" htmlFor="manager-id-card-search">{tManagerUi('search_students')}</label>
              <input name="manager_id_card_search" maxLength={100} id="manager-id-card-search" className="mgr-input mgr-input-with-icon text-xs py-1.5" placeholder={tManagerUi('search_name_smart_id_phone')} value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>

            <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 mb-3">
              <MultiSelectDropdown id="manager-id-card-shift-filter" name="shiftFilter" aria-label="Filter by Shift" data-testid="manager-id-card-shift-filter" options={shiftOptions.map((shift) => ({ value: shift, label: shiftLabels[shift] ?? shift }))} values={shiftFilters} onChange={(next) => { setShiftFilters(next); setPage(0); }} placeholder={tManagerUi('all_shifts')} selectedCountLabel={(count) => tManagerUi('n_shifts_selected', { count })} emptyMessage={tManagerUi('no_shifts_configured')} />
              <select id="manager-id-card-status-filter" name="statusFilter" aria-label="Filter by Status" data-testid="manager-id-card-status-filter" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} className="w-full min-h-11 rounded-lg border border-border bg-surface px-2 py-1.5 text-xs text-primary-text font-medium">
                <option value="All">{tManagerUi('all_status')}</option>
                {MANAGER_STUDENT_STATUSES.map((status) => (
                  <option key={status} value={status}>{getStatusLabel(status)}</option>
                ))}
              </select>
            </div>

            {requestedId && !isPending && !selected && <p className="mgr-input-hint" role="alert" data-testid="manager-student-id-card-request-not-found">{tManagerUi('no_loaded_student_matches_the_requested_smart_id')}{requestedId}{tManagerUi('no_other_student_s_card_has_been_selected')}</p>}
            <div className="mgr-idcard-student-list">
              {isPending ? (
                <div className="mgr-loading-state flex items-center justify-center p-6" role="status"><Loader2 className="w-6 h-6 text-primary-text motion-safe:animate-spin" aria-hidden="true" /></div>
              ) : filtered.length === 0 ? (
                <ManagerMembersIdCardGeneratorEmptyState className="mgr-empty-state"><div className="mgr-empty-icon"><Search size={36} strokeWidth={2} /></div><p className="mgr-empty-title">{tManagerUi('no_students_found')}</p></ManagerMembersIdCardGeneratorEmptyState>
              ) : paginatedStudents.map((student: ManagerStudent) => {
                const initials = student.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
                const statusLabel = getStatusLabel(student.status);
                const isChecked = bulkSelectedIds.includes(student.smartId);
                return (
                  <div
                    key={student.smartId}
                    onClick={() => selectStudent(student.smartId)}
                    className={`mgr-idcard-student-row flex items-center gap-2 cursor-pointer${student.smartId === selectedId ? ' mgr-idcard-student-row--active' : ''}${isChecked ? ' bg-primary-subtle' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-pressed={student.smartId === selectedId}
                    onKeyDown={(e) => {
                      if ((e.target as HTMLElement).tagName === 'INPUT') return;
                      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectStudent(student.smartId); }
                    }}
                  >
                    <input id={`idcard-select-${student.id}`} name={`select_student_${student.id}`} type="checkbox" checked={isChecked} onChange={(e) => toggleSelectOne(student.smartId, e as unknown as React.MouseEvent)} onClick={(e) => e.stopPropagation()} className="rounded border-border text-primary-text focus:ring-focus-ring h-4 w-4 shrink-0" aria-label={`Select ${student.name} for bulk ID card dispatch`} />
                    <div className="mgr-avatar-sm shrink-0">{initials}</div>
                    <div className="mgr-idcard-student-info flex-1 min-w-0">
                      <p className="mgr-cell-name truncate">{student.name}</p>
                      <p className="mgr-cell-sub truncate">{[student.smartId, student.plan, shiftLabels[student.shift] ?? student.shift, student.seat].filter(Boolean).join(' · ')}</p>
                    </div>
                    <span className={`shrink-0 ${student.status === MANAGER_STUDENT_STATUS_ACTIVE ? 'mgr-badge mgr-badge--success' : student.status === MANAGER_STUDENT_STATUS_SUSPENDED ? 'mgr-badge mgr-badge--warning' : 'mgr-badge mgr-badge--danger'} hidden xs:inline-flex`}>{statusLabel}</span>
                  </div>
                );
              })}
            </div>

            <ManagerMembersIdCardPaginationBar effectivePage={effectivePage} pageSize={pageSize} totalFiltered={filtered.length} totalPages={totalPages} onPrev={() => setPage((p) => Math.max(0, p - 1))} onNext={() => setPage((p) => Math.min(totalPages - 1, p + 1))} />
          </div>
        </div>

        <div className="mgr-idcard-preview-panel">
          {cardData ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 w-full no-print bg-surface p-2.5 rounded-xl border border-border">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse" />
                  <p className="mgr-page-subtitle mgr-idcard-preview-label mb-0 font-bold">{tManagerUi('preview')} {selected?.name}</p>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${themeBadgeClass}`}>{cardData.plan || '—'}</span>
                  <span className="text-xs font-mono font-bold text-primary-text bg-primary-subtle border border-border px-2 py-0.5 rounded-full hidden sm:inline-block">85.60 mm × 53.98 mm (8.56 cm × 5.4 cm)</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-card border border-border text-xs font-semibold text-text-secondary">
                    {([{ val: '100', label: '100%', title: '100% 1:1 Physical Print Size' }, { val: '133', label: 'HD', title: '133% HD Studio Size' }, { val: '150', label: '150%', title: '150% Studio Ultra Size' }] as const).map((opt) => (
                      <button key={opt.val} type="button" onClick={() => setPreviewScale(opt.val)} className={`min-h-11 px-2.5 py-1 rounded motion-safe:transition-colors cursor-pointer ${previewScale === opt.val ? 'bg-primary text-on-primary font-bold shadow-card' : 'hover:text-text-primary'}`} title={opt.title}>{opt.label}</button>
                    ))}
                  </div>
                  <span className="text-xs font-bold text-text-secondary bg-surface px-2.5 py-1 rounded-full border border-border">PVC CR-80</span>
                </div>
              </div>

              <div className="w-full">
                <div className="mgr-idcard-workbench">
                  <ManagerMembersIdCardThemedCard theme={activeTheme} data={cardData} side={cardSide} scale={previewScale} onSideChange={setCardSide} forceSide="interactive" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-text-secondary mt-2 px-1 no-print">
                  <span className="flex items-center gap-1.5 flex-wrap">
                    <span>Standard ISO/IEC 7810 ID-1 PVC Format</span><span className="hidden sm:inline">·</span>
                    <span className="font-mono font-medium text-text-primary">85.60 mm × 53.98 mm (8.56 cm × 5.4 cm)</span>
                  </span>
                  <span className="text-text-secondary hidden sm:inline">Corner Radius: 3.18 mm</span>
                </div>
              </div>

              <div className="w-full no-print mt-3 flex items-center justify-center sm:justify-end gap-2.5 flex-wrap">
                <button type="button" onClick={handleShareWhatsApp} data-testid="manager-students-id-card-whatsapp-share" title="Share ID Card via WhatsApp" aria-label="Share ID Card via WhatsApp" className="mgr-btn-compact-wa min-h-11"><MessageSquare size={13} strokeWidth={2} /><span>Share via WhatsApp</span></button>
                <button type="button" onClick={() => { void handlePrintSelected(); }} disabled={isRecordingPrint} title={tManagerUi('print_id_card')} aria-label={tManagerUi('print_id_card')} className="mgr-btn-compact-print min-h-11 disabled:opacity-60" data-testid="manager-students-id-card-print">
                  <Printer size={13} strokeWidth={2} /><span>{bulkSelectedIds.length > 1 ? `Print ${bulkSelectedIds.length} Cards` : `${tManagerUi('print_id_card')} (PVC)`}</span>
                </button>
              </div>

              <div className="hidden print:block mgr-print-container print-mode-pvc_single">
                <div>
                  {((printTargets ?? bulkStudents).length > 0 ? (printTargets ?? bulkStudents).map(getStudentCardData) : [cardData]).map((itemData) => {
                    const theme = resolveIdCardPlanTheme(itemData.plan);
                    return (
                      <Fragment key={`print-duplex-${itemData.smartId}`}>
                        <div className="break-after-page"><ManagerMembersIdCardThemedCard theme={theme} data={itemData} forceSide="front" /></div>
                        <div className="break-after-page"><ManagerMembersIdCardThemedCard theme={theme} data={itemData} forceSide="back" /></div>
                      </Fragment>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="mgr-card mgr-idcard-empty-card"><div className="mgr-empty-state"><div className="mgr-empty-icon"><IdCard size={40} strokeWidth={2} /></div><p className="mgr-empty-title">{tManagerUi('no_student_selected')}</p><p className="mgr-empty-sub">{tManagerUi('search_and_select_a_student_to_preview_the_id_card')}</p></div></div>
          )}
        </div>
      </div>
      <ManagerMembersIdCardBulkDispatchModal isOpen={isBulkModalOpen} onClose={() => setIsBulkModalOpen(false)} students={bulkStudents} onRecordBulkPrint={handleRecordBulkPrint} onComplete={() => { setIsBulkModalOpen(false); setBulkSelectedIds([]); }} />
    </div>
  );
}

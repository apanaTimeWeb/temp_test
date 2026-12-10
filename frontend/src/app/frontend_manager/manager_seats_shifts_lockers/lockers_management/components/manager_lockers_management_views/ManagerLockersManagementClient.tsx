'use client';

import { ManagerLockersManagementNativeTable } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_table_parts/ManagerLockersManagementNativeTable';
import { getLockerColumns } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementColumns';
import { ManagerLockersManagementGridView } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementGridView';
import { ManagerLockersManagementModals } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementModals';
import { ManagerLockersManagementToolbar } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementToolbar';
import {
  MANAGER_LOCKERS_SAMPLE_DATA,
  type ManagerLockersManagementSampleLocker as Locker,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/config/manager_lockers_management.demo_data';
import { useManagerLockersDialogFocus } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/hooks/ManagerLockersManagementDialogFocus';
import { managerSeatsLockerDraftSchema } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/schemas/ManagerLockersManagementDraftSchemas';
import { sanitizeManagerLockersCsvCell } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementCsv';
import { formatManagerLockerInr } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementCurrency';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, DoorClosed, Download, LayoutGrid, List, Plus } from 'lucide-react';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

export function ManagerLockersManagementClient() {
  const tManagerUi = useTranslations('manager.manager_lockers.ui');
  const isDemoMode = isFrontendDemoModeEnabled();
  const [lockers, setLockers] = useState<Locker[]>(() =>
    isDemoMode ? [...MANAGER_LOCKERS_SAMPLE_DATA] : []
  );

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void apiFetch<unknown>('/api/v1/manager/lockers', { method: 'GET' })
      .then((res) => {
        if (!active || !res.success) return;
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? ((res.data as { items: unknown[] }).items)
            : [];
        const mapped: Locker[] = rows.map((raw) => {
          const r = raw as Record<string, unknown>;
          const st = String(r.status ?? 'FREE').trim().toUpperCase();
          const status: Locker['status'] =
            st === 'OCCUPIED'
              ? 'Occupied'
              : st === 'EXPIRED'
                ? 'Expired'
                : st === 'MAINTENANCE' || st === 'REPAIR'
                  ? 'Maintenance'
                  : 'Free';
          const lockerNo = String(r.lockerNumber ?? r.lockerCode ?? r.id ?? '');
          const studentName = r.studentName ? String(r.studentName) : r.student ? String(r.student) : '';
          return {
            id: lockerNo,
            lockerId: lockerNo,
            status,
            assignedTo: studentName,
            studentId: r.smartId ? String(r.smartId) : r.memberCode ? String(r.memberCode) : '',
            assignedSince: r.assignedSince ? String(r.assignedSince).slice(0, 10) : '',
            student: studentName || undefined,
            smartId: r.smartId ? String(r.smartId) : r.memberCode ? String(r.memberCode) : undefined,
            keyNo: r.keyNumber ? String(r.keyNumber) : r.keyNo ? String(r.keyNo) : undefined,
            deposit: r.depositMinor !== undefined ? Math.round(Number(r.depositMinor) / 100) : typeof r.deposit === 'number' ? r.deposit : undefined,
            expiry: r.expiryDate ? String(r.expiryDate).slice(0, 10) : r.expiry ? String(r.expiry).slice(0, 10) : undefined,
          };
        });
        setLockers(mapped);
      })
      .catch(() => {
        if (active) setLockers([]);
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedLockerStudent, setSelectedLockerStudent] = useState<Locker | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [mainTableSearch, setMainTableSearch] = useState('');
  const [showAssign, setShowAssign] = useState<Locker | null>(null);
  const [freeTarget, setFreeTarget] = useState<Locker | null>(null);
  const [lostKeyTarget, setLostKeyTarget] = useState<Locker | null>(null);
  const [keyStatus, setKeyStatus] = useState<'returned' | 'lost'>('returned');
  const [remarks, setRemarks] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const activeDialog = showAddModal ? 'add-locker' : showAssign ? 'assign-locker' : freeTarget ? 'free-locker' : false;

  useManagerLockersDialogFocus(
    dialogRef,
    () => {
      setShowAddModal(false);
      setShowAssign(null);
      setFreeTarget(null);
      setSelectedLockerStudent(null);
      setLostKeyTarget(null);
    },
    activeDialog || Boolean(selectedLockerStudent) || Boolean(lostKeyTarget)
  );

  const { watch, setValue, reset, clearErrors, formState } = useForm({
    resolver: zodResolver(managerSeatsLockerDraftSchema),
    defaultValues: { lockerId: '' },
    mode: 'onChange',
  });
  const newLockerId = watch('lockerId');
  const addError = formState.errors.lockerId?.message;

  const handleAssignLocker = async (studentName: string, studentId: string, keyNumber?: string, expiryDate?: string) => {
    if (!showAssign) return;
    if (!isDemoMode) {
      try {
        await apiFetch(`/api/v1/manager/lockers/${encodeURIComponent(showAssign.lockerId)}/allot`, {
          method: 'POST',
          headers: { 'Idempotency-Key': createIdempotencyKey() },
          body: JSON.stringify({
            memberId: studentId || showAssign.lockerId,
            expiryDate: expiryDate || undefined,
          }),
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Failed to allot locker #${showAssign.lockerId}`);
        return;
      }
    }
    setLockers((prev) =>
      prev.map((l) =>
        l.lockerId === showAssign.lockerId
          ? {
              ...l,
              status: 'Occupied' as const,
              assignedTo: studentName,
              studentId: studentId || `LIB-${Math.floor(100 + Math.random() * 900)}`,
              assignedSince: new Date().toISOString().slice(0, 10),
              keyNumber: keyNumber || l.keyNumber || `KEY-${showAssign.lockerId}`,
              expiryDate: expiryDate || l.expiryDate,
              lostKeyReported: false,
              lostKeyFine: undefined,
            }
          : l
      )
    );
    toast.success(`Locker #${showAssign.lockerId} successfully allotted to ${studentName}`, {
      id: `locker-assign-${showAssign.lockerId}`,
    });
    setShowAssign(null);
  };

  const handleConfirmLostKey = async (lockerId: string, fineAmount: number, _deductFromDeposit: boolean, vacateNow: boolean) => {
    if (!isDemoMode) {
      try {
        await apiFetch(`/api/v1/manager/lockers/${encodeURIComponent(lockerId)}/report-lost-key`, {
          method: 'PATCH',
          headers: { 'Idempotency-Key': createIdempotencyKey() },
          body: JSON.stringify({
            fineMinor: Math.max(0, Math.round(Number(fineAmount || 0) * 100)),
          }),
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Failed to report lost key for locker #${lockerId}`);
        return;
      }
    }
    setLockers((prev) =>
      prev.map((l) => {
        if (l.lockerId !== lockerId) return l;
        if (vacateNow) {
          return { ...l, status: 'Free' as const, assignedTo: '—', studentId: '—', assignedSince: '—', lostKeyReported: false, lostKeyFine: undefined };
        }
        return { ...l, lostKeyReported: true, lostKeyFine: fineAmount };
      })
    );
    toast.success(
      vacateNow
        ? `Locker #${lockerId} vacated. ${formatManagerLockerInr(fineAmount)} lost key fine processed (Net refund: ${formatManagerLockerInr(500 - fineAmount)}).`
        : `Lost key penalty of ${formatManagerLockerInr(fineAmount)} recorded on Locker #${lockerId}.`,
      { id: `locker-lost-key-${lockerId}` }
    );
    setLostKeyTarget(null);
  };

  const handleConfirmVacateLocker = async () => {
    if (!freeTarget) return;
    if (!isDemoMode) {
      try {
        await apiFetch(`/api/v1/manager/lockers/${encodeURIComponent(freeTarget.lockerId)}/release`, {
          method: 'PATCH',
          headers: { 'Idempotency-Key': createIdempotencyKey() },
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Failed to release locker #${freeTarget.lockerId}`);
        return;
      }
    }
    const netRefund = keyStatus === 'lost' ? 350 : 500;
    setLockers((prev) =>
      prev.map((l) => (l.lockerId === freeTarget.lockerId ? { ...l, status: 'Free' as const, assignedTo: '-', assignedSince: '-' } : l))
    );
    toast.success(tManagerUi('vacate_success_toast', { id: freeTarget.lockerId, amount: netRefund }), {
      id: `locker-vacate-${freeTarget.lockerId}`,
    });
    setFreeTarget(null);
    setKeyStatus('returned');
    setRemarks('');
  };

  const handleAddLocker = () => {
    if (!newLockerId.trim()) {
      toast.error('Please enter a locker ID', { id: 'locker-add-empty' });
      return;
    }
    const id = newLockerId.trim().toUpperCase();
    if (lockers.some((l) => l.lockerId.toUpperCase() === id)) {
      toast.error(`Locker ${id} already exists`, { id: `locker-add-dup-${id}` });
      return;
    }
    const newLocker: Locker = { id, lockerId: id, status: 'Free', assignedTo: '—', studentId: '—', assignedSince: '—' };
    setLockers((prev) => [newLocker, ...prev]);
    toast.success(`Locker ${id} added successfully`, { id: `locker-add-ok-${id}` });
    setShowAddModal(false);
    reset({ lockerId: '' });
  };

  const handleExportCsv = () => {
    const headers = ['Locker ID', 'Status', 'Assigned To', 'Student ID', 'Assigned Since'];
    const rows = filtered.map((l) =>
      [l.lockerId, l.status, l.assignedTo, l.studentId ?? '—', l.assignedSince].map(sanitizeManagerLockersCsvCell)
    );
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `lockers_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Lockers exported successfully', { id: 'locker-export-csv' });
  };

  const expiredLockersCount = useMemo(
    () => lockers.filter((l) => (l.status === 'Occupied' || l.status === 'Expired') && Boolean(l.expiryDate && new Date(l.expiryDate) < new Date())).length,
    [lockers]
  );

  const filtered = useMemo(() => {
    const q = mainTableSearch.trim().toLowerCase();
    return lockers.filter((l) => {
      const isExpired = (l.status === 'Occupied' || l.status === 'Expired') && Boolean(l.expiryDate && new Date(l.expiryDate) < new Date());
      const matchStatus = statusFilter === 'Expired' ? isExpired || l.status === 'Expired' : statusFilter === 'all' ? true : l.status === statusFilter;
      const matchQ = !q || l.lockerId.toLowerCase().includes(q) || (l.assignedTo && l.assignedTo.toLowerCase().includes(q)) || (l.studentId && l.studentId.toLowerCase().includes(q)) || (l.keyNumber && l.keyNumber.toLowerCase().includes(q));
      return matchStatus && matchQ;
    });
  }, [lockers, statusFilter, mainTableSearch]);

  const colDefs = useMemo(
    () =>
      getLockerColumns({
        tManagerUi,
        onShowAssign: setShowAssign,
        onSetFreeTarget: setFreeTarget,
        onSelectLocker: (l) => setSelectedLockerStudent(l),
        onReportLostKey: (l) => setLostKeyTarget(l),
      }),
    [tManagerUi]
  );

  return (
    <>
      <div className="ss-page !p-0 space-y-4 w-full min-w-0">
        <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary flex items-center justify-center shrink-0">
                <DoorClosed size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold text-primary">Lockers Management</h1>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary">
                    {filtered.length} {filtered.length === 1 ? 'Locker' : 'Lockers'}
                  </span>
                </div>
                <p className="text-xs text-secondary mt-0.5">Manage locker allocations, key handovers, security deposits, and real-time availability</p>
                <p className="sr-only" role="status" data-testid="manager-seats-contract-warning">
                  {tManagerUi('sample_data_only_writes_are_disabled_until_the_verified_8ca5b6')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center p-1 rounded-xl bg-surface border border-border">
                <button type="button" onClick={() => setViewMode('grid')} aria-pressed={viewMode === 'grid'} className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-primary text-on-primary shadow-sm' : 'text-secondary hover:text-primary'}`}>
                  <LayoutGrid size={13} /> Grid View
                </button>
                <button type="button" onClick={() => setViewMode('table')} aria-pressed={viewMode === 'table'} className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer ${viewMode === 'table' ? 'bg-primary text-on-primary shadow-sm' : 'text-secondary hover:text-primary'}`}>
                  <List size={13} /> Table View
                </button>
              </div>
              <button type="button" className="mgr-btn-outline flex items-center gap-1.5 text-xs font-semibold py-1.5 px-3 rounded-lg border border-border bg-card hover:bg-surface-highlight motion-safe:transition-colors cursor-pointer" onClick={handleExportCsv}>
                <Download size={14} /> Export CSV
              </button>
              <button type="button" className="ss-btn-primary ss-btn-start flex items-center gap-1.5 text-xs font-semibold py-1.5 px-3.5 rounded-lg" onClick={() => { reset({ lockerId: '' }); clearErrors(); setShowAddModal(true); }}>
                <Plus size={15} />
                {tManagerUi('add_locker')}
              </button>
            </div>
          </div>

          <ManagerLockersManagementToolbar lockers={lockers} statusFilter={statusFilter} setStatusFilter={setStatusFilter} mainTableSearch={mainTableSearch} setMainTableSearch={setMainTableSearch} tManagerUi={tManagerUi} />

          {expiredLockersCount > 0 && statusFilter !== 'Expired' && (
            <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 motion-safe:animate-in motion-safe:fade-in">
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
                <span><strong>{expiredLockersCount} Locker(s) with Expired Seat Plans:</strong> Student library tenures have ended, but physical keys are unreturned.</span>
              </div>
              <button type="button" data-testid="manager-filter-expired-lockers-btn" onClick={() => setStatusFilter('Expired')} className="px-3 py-1 rounded-lg text-xs font-bold border border-amber-500/40 bg-amber-500/20 text-amber-700 dark:text-amber-300 hover:bg-amber-500/30 motion-safe:transition-colors cursor-pointer shrink-0">
                View Expired Lockers
              </button>
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="ss-empty-state" role="status">
            <p className="ss-empty-state__icon">🔒</p>
            <p className="ss-empty-state__title">{statusFilter === 'all' ? tManagerUi('no_lockers_added_yet') : tManagerUi('no_lockers_match_current_filter')}</p>
            {statusFilter === 'all' && (
              <button type="button" className="ss-btn-primary" onClick={() => { reset({ lockerId: '' }); clearErrors(); setShowAddModal(true); }}>
                <Plus size={15} />
                {tManagerUi('add_locker')}
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <ManagerLockersManagementGridView lockers={filtered} onSelectLocker={(l) => setSelectedLockerStudent(l)} onShowAssign={(l) => setShowAssign(l)} />
        ) : (
          <div className="bg-card border border-border rounded-2xl p-3.5 sm:p-5 shadow-xs overflow-hidden">
            <div className="overflow-x-auto -mx-3.5 sm:mx-0 px-3.5 sm:px-0">
              <ManagerLockersManagementNativeTable rows={filtered} columns={colDefs} label={tManagerUi('lockers')} getRowKey={(row) => String(row.lockerId)} />
            </div>
          </div>
        )}
      </div>

      <ManagerLockersManagementModals
        dialogRef={dialogRef}
        showAddModal={showAddModal}
        newLockerId={newLockerId}
        addError={addError}
        onLockerIdChange={(val) => setValue('lockerId', val, { shouldDirty: true, shouldValidate: true })}
        onCloseAdd={() => setShowAddModal(false)}
        onSubmitAdd={handleAddLocker}
        showAssign={showAssign}
        onCloseAssign={() => setShowAssign(null)}
        onAssignLocker={handleAssignLocker}
        freeTarget={freeTarget}
        keyStatus={keyStatus}
        setKeyStatus={setKeyStatus}
        remarks={remarks}
        setRemarks={setRemarks}
        onCloseFree={() => setFreeTarget(null)}
        onConfirmFree={handleConfirmVacateLocker}
        selectedLockerStudent={selectedLockerStudent}
        onCloseStudent={() => setSelectedLockerStudent(null)}
        onTriggerFreeFromStudent={(l) => { setSelectedLockerStudent(null); setFreeTarget(l); }}
        onTriggerLostKeyFromStudent={(l) => { setSelectedLockerStudent(null); setLostKeyTarget(l); }}
        lostKeyTarget={lostKeyTarget}
        onCloseLostKey={() => setLostKeyTarget(null)}
        onConfirmLostKey={handleConfirmLostKey}
      />

      <div className="hidden" aria-hidden="true">
        <input
          maxLength={30}
          id="rbg4-managerseatsshiftslockerslockersclient-175"
          disabled
          title={tManagerUi('locker_assignment_unavailable_host_mutation_contract_not_e5fc07')}
        />
      </div>
    </>
  );
}

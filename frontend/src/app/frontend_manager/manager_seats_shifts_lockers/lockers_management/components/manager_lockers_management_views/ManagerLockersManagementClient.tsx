'use client';

import { ManagerLockersManagementNativeTable } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_table_parts/ManagerLockersManagementNativeTable';
import { getLockerColumns } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementColumns';
import { ManagerLockersManagementErrorBoundary } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_states/ManagerLockersManagementErrorBoundary';
import { ManagerLockersManagementGridView } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementGridView';
import { ManagerLockersManagementModals } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementModals';
import { ManagerLockersManagementToolbar } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementToolbar';
import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import { useManagerLockersDialogFocus } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/hooks/ManagerLockersManagementDialogFocus';
import { useManagerLockersManagementData } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/hooks/useManagerLockersManagementData';
import { managerSeatsLockerDraftSchema } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/schemas/ManagerLockersManagementDraftSchemas';
import { sanitizeManagerLockersCsvCell } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementCsv';
import { formatManagerLockerInr } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementCurrency';
import {
  formatLockerLocalIsoDate,
  isLockerDateExpired,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementFormatting';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, DoorClosed, Download, LayoutGrid, List, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from '@/lib/toast';

export function ManagerLockersManagementClient() {
  const tManagerUi = useTranslations('manager.manager_lockers.ui');
  const { lockers, assignableStudents, policy, isError, refetch, assignLocker, reportLostKey, vacateLocker, createLocker } = useManagerLockersManagementData();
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
  const activeDialog = showAddModal
    ? 'add-locker'
    : showAssign
      ? 'assign-locker'
      : freeTarget
        ? 'free-locker'
        : selectedLockerStudent
          ? 'student-locker'
          : lostKeyTarget
            ? 'lost-key-locker'
            : false;

  useManagerLockersDialogFocus(
    dialogRef,
    () => {
      setShowAddModal(false);
      setShowAssign(null);
      setFreeTarget(null);
      setSelectedLockerStudent(null);
      setLostKeyTarget(null);
    },
    activeDialog
  );

  const { watch, setValue, setError, reset, clearErrors, formState } = useForm({
    resolver: zodResolver(managerSeatsLockerDraftSchema),
    defaultValues: { lockerId: '' },
    mode: 'onChange',
  });
  const newLockerId = watch('lockerId');
  const addError = formState.errors.lockerId?.message;

  const handleAssignLocker = async (studentName: string, studentId: string, keyNumber?: string, expiryDate?: string) => {
    if (!showAssign) return;
    const matched = assignableStudents.find(
      (s) => s.smartId === studentId || s.uuid === studentId || s.name === studentName,
    );
    const resolvedMemberId = matched?.uuid || studentId;
    try {
      await assignLocker(showAssign.lockerId, studentName, resolvedMemberId, keyNumber, expiryDate);
    } catch {
      return;
    }
    toast.success(`Locker #${showAssign.lockerId} successfully allotted to ${studentName}`, {
      id: `locker-assign-${showAssign.lockerId}`,
    });
    setShowAssign(null);
  };

  const handleConfirmLostKey = async (lockerId: string, fineAmount: number, deductFromDeposit: boolean, vacateNow: boolean, modalRemarks?: string) => {
    const target = lockers.find((l) => l.lockerId === lockerId);
    const resolvedNotes = (modalRemarks ?? remarks).trim() || undefined;
    try { await reportLostKey(lockerId, fineAmount, vacateNow, deductFromDeposit, resolvedNotes); } catch { return; }
    const depositAmount = typeof target?.heldDepositMinor === 'number' ? target.heldDepositMinor / 100 : null;
    const unpaidExcess = depositAmount !== null && deductFromDeposit ? Math.max(0, fineAmount - depositAmount) : 0;
    const netRefund = depositAmount !== null && deductFromDeposit ? Math.max(0, depositAmount - fineAmount) : 0;
    const detailSuffix = depositAmount !== null && deductFromDeposit
      ? unpaidExcess > 0
        ? ` (Deposit forfeited; ${formatManagerLockerInr(unpaidExcess, true)} posted as PENDING fine)`
        : vacateNow && netRefund > 0
          ? ` (Process ${formatManagerLockerInr(netRefund, true)} refund payout in Admin Finance → Refunds / Security Deposits)`
          : ''
      : '';
    toast.success(
      vacateNow
        ? `Locker #${lockerId} vacated. ${formatManagerLockerInr(fineAmount)} lost key fine processed${detailSuffix}.`
        : `Lost key penalty of ${formatManagerLockerInr(fineAmount)} recorded on Locker #${lockerId}${detailSuffix}.`,
      { id: `locker-lost-key-${lockerId}` },
    );
    setLostKeyTarget(null);
    setRemarks('');
  };

  const handleConfirmVacateLocker = async () => {
    if (!freeTarget) return;
    const configuredFine = policy ? policy.lostKeyFeeMinor / 100 : 0;
    const depositAmount = typeof freeTarget.heldDepositMinor === 'number' ? freeTarget.heldDepositMinor / 100 : null;
    try {
      if (keyStatus === 'lost') {
        await reportLostKey(freeTarget.lockerId, configuredFine, true, depositAmount !== null && depositAmount > 0, remarks.trim() || undefined);
      } else {
        await vacateLocker(freeTarget.lockerId);
      }
    } catch {
      return;
    }
    const unpaidExcess = keyStatus === 'lost' && depositAmount !== null ? Math.max(0, configuredFine - depositAmount) : 0;
    const netRefund = depositAmount !== null ? Math.max(0, depositAmount - (keyStatus === 'lost' ? configuredFine : 0)) : 0;
    if (keyStatus === 'lost' && policy === null) {
      toast.warning(
        `Locker #${freeTarget.lockerId} vacated with ₹0 lost-key fine because no Admin locker policy is configured.`,
        { id: `locker-vacate-no-policy-${freeTarget.lockerId}` },
      );
    } else {
      toast.success(
        unpaidExcess > 0
          ? `Locker #${freeTarget.lockerId} vacated. Deposit forfeited; ${formatManagerLockerInr(unpaidExcess, true)} posted as PENDING fine.`
          : depositAmount !== null && netRefund > 0
            ? `Locker #${freeTarget.lockerId} vacated. Process ${formatManagerLockerInr(netRefund, true)} refund payout in Admin Finance → Refunds / Security Deposits.`
            : `Locker #${freeTarget.lockerId} vacated successfully.`,
        { id: `locker-vacate-${freeTarget.lockerId}` },
      );
    }
    setFreeTarget(null);
    setKeyStatus('returned');
    setRemarks('');
  };

  const handleAddLocker = async () => {
    if (!newLockerId.trim()) {
      setError('lockerId', { type: 'manual', message: 'Please enter a locker ID.' });
      toast.error('Please enter a locker ID', { id: 'locker-add-empty' });
      return;
    }
    const id = newLockerId.trim().toUpperCase();
    if (lockers.some((l) => l.lockerId.toUpperCase() === id)) {
      toast.error(`Locker ${id} already exists`, { id: `locker-add-dup-${id}` });
      return;
    }
    try {
      await createLocker(id, `KEY-${id}`);
    } catch {
      return;
    }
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
    link.setAttribute('download', `lockers_export_${formatLockerLocalIsoDate()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Lockers exported successfully', { id: 'locker-export-csv' });
  };

  const expiredLockersCount = useMemo(
    () => lockers.filter((l) => (l.status === 'Occupied' || l.status === 'Expired') && isLockerDateExpired(l.expiryDate)).length,
    [lockers],
  );

  const filtered = useMemo(() => {
    const q = mainTableSearch.trim().toLowerCase();
    return lockers.filter((l) => {
      const isExpired = (l.status === 'Occupied' || l.status === 'Expired') && isLockerDateExpired(l.expiryDate);
      const matchStatus = statusFilter === 'Expired' ? isExpired || l.status === 'Expired' : statusFilter === 'all' ? true : l.status === statusFilter;
      const matchQ = !q || l.lockerId.toLowerCase().includes(q) || (l.assignedTo && l.assignedTo.toLowerCase().includes(q)) || (l.studentId && l.studentId.toLowerCase().includes(q)) || (l.keyNumber && l.keyNumber.toLowerCase().includes(q));
      return matchStatus && matchQ;
    });
  }, [lockers, statusFilter, mainTableSearch]);

  const handleMarkAvailable = useCallback(async (locker: Locker) => {
    try { await vacateLocker(locker.lockerId); toast.success(`Locker #${locker.lockerId} marked available (Free).`, { id: `locker-free-${locker.lockerId}` }); } catch { return; }
  }, [vacateLocker]);
  const colDefs = useMemo(() => getLockerColumns({ tManagerUi, onShowAssign: setShowAssign, onSetFreeTarget: setFreeTarget, onSelectLocker: setSelectedLockerStudent, onReportLostKey: setLostKeyTarget, onMarkAvailable: (l) => { void handleMarkAvailable(l); } }), [tManagerUi, handleMarkAvailable]);

  return (
    <ManagerLockersManagementErrorBoundary>
      <div className="ss-page !p-0 space-y-4 w-full min-w-0">
        <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-subtle text-text-primary flex items-center justify-center shrink-0">
                <DoorClosed size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold text-text-primary">Lockers Management</h1>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary-subtle text-text-primary">
                    {filtered.length} {filtered.length === 1 ? 'Locker' : 'Lockers'}
                  </span>
                </div>
                <p className="text-xs text-text-secondary mt-0.5">Manage locker allocations, key handovers, security deposits, and real-time availability</p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center p-1 rounded-xl bg-surface border border-border">
                <button type="button" onClick={() => setViewMode('grid')} aria-pressed={viewMode === 'grid'} className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}>
                  <LayoutGrid size={13} /> Grid View
                </button>
                <button type="button" onClick={() => setViewMode('table')} aria-pressed={viewMode === 'table'} className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer ${viewMode === 'table' ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}>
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

          <ManagerLockersManagementToolbar lockers={lockers} isError={isError} statusFilter={statusFilter} setStatusFilter={setStatusFilter} mainTableSearch={mainTableSearch} setMainTableSearch={setMainTableSearch} tManagerUi={tManagerUi} />

          {isError && (
            <div role="alert" className="p-3 rounded-xl border border-danger bg-danger-bg text-danger text-xs flex items-center justify-between gap-2.5">
              <span>Failed to load live lockers from server.</span>
              <button type="button" onClick={() => void refetch()} className="px-3 py-1 rounded-lg border border-border bg-card text-text-primary text-xs font-semibold hover:bg-surface-hover cursor-pointer">
                Retry
              </button>
            </div>
          )}

          {expiredLockersCount > 0 && statusFilter !== 'Expired' && (
            <div className="p-3.5 rounded-xl border border-warning bg-warning-bg text-warning text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 motion-safe:animate-in motion-safe:fade-in">
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="text-warning shrink-0" />
                <span><strong>{expiredLockersCount} Locker(s) with Expired Seat Plans:</strong> Student library tenures have ended, but physical keys are unreturned.</span>
              </div>
              <button type="button" data-testid="manager-filter-expired-lockers-btn" onClick={() => setStatusFilter('Expired')} className="px-3 py-1 rounded-lg text-xs font-bold border border-warning bg-warning-bg text-warning hover:opacity-80 motion-safe:transition-colors cursor-pointer shrink-0">
                View Expired Lockers
              </button>
            </div>
          )}
        </div>

        {!isError && filtered.length === 0 ? (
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
          <div className="bg-card border border-border rounded-2xl p-3.5 sm:p-5 shadow-card overflow-hidden">
            <div className="overflow-x-auto -mx-3.5 sm:mx-0 px-3.5 sm:px-0">
              <ManagerLockersManagementNativeTable rows={filtered} columns={colDefs} label={tManagerUi('lockers')} getRowKey={(row) => String(row.lockerId)} />
            </div>
          </div>
        )}
      </div>

      <ManagerLockersManagementModals
        dialogRef={dialogRef} assignableStudents={assignableStudents} policy={policy}
        showAddModal={showAddModal} newLockerId={newLockerId} addError={addError}
        onLockerIdChange={(val) => setValue('lockerId', val, { shouldDirty: true, shouldValidate: true })}
        onCloseAdd={() => setShowAddModal(false)} onSubmitAdd={handleAddLocker}
        showAssign={showAssign} onCloseAssign={() => setShowAssign(null)} onAssignLocker={handleAssignLocker}
        freeTarget={freeTarget} keyStatus={keyStatus} setKeyStatus={setKeyStatus} remarks={remarks} setRemarks={setRemarks}
        onCloseFree={() => setFreeTarget(null)} onConfirmFree={handleConfirmVacateLocker}
        selectedLockerStudent={selectedLockerStudent} onCloseStudent={() => setSelectedLockerStudent(null)}
        onTriggerFreeFromStudent={(l) => { setSelectedLockerStudent(null); setFreeTarget(l); }}
        onTriggerLostKeyFromStudent={(l) => { setSelectedLockerStudent(null); setLostKeyTarget(l); }}
        onMarkAvailableFromStudent={(l) => { void handleMarkAvailable(l); }}
        lostKeyTarget={lostKeyTarget} onCloseLostKey={() => setLostKeyTarget(null)} onConfirmLostKey={handleConfirmLostKey}
      />
    </ManagerLockersManagementErrorBoundary>
  );
}

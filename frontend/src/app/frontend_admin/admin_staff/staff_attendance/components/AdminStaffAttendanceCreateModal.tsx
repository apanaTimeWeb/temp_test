'use client';
// RESPONSIBILITY: Owner-local tabbed modal to Mark Attendance, Create Roster Slot, and Submit Leave Request using live staff/shift options.

import {
  createAdminStaffLeave,
  createAdminStaffRoster,
  fetchAdminStaffAttendanceShiftOptions,
  fetchAdminStaffAttendanceStaffOptions,
  markAdminStaffAttendance,
  type AdminStaffAttendanceShiftOption,
  type AdminStaffAttendanceStaffOption,
} from '@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.api';
import { ADMIN_STAFF_ATTENDANCE_QUERY_KEYS } from '@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.query_keys';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

type CreateMode = 'attendance' | 'roster' | 'leave';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const toToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function AdminStaffAttendanceCreateModal({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const { selectedBranchId, branches: rawBranches } = useAdminBranch();
  const branches = Array.isArray(rawBranches) ? rawBranches : [];
  const defaultBranch = selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL' ? selectedBranchId : (branches[0]?.id ?? '');
  const [mode, setMode] = useState<CreateMode>('attendance');
  const [branchId, setBranchId] = useState(defaultBranch);
  const activeBranch = (branchId || defaultBranch).trim();
  const [staffId, setStaffId] = useState('');
  const [staffSearch, setStaffSearch] = useState('');
  const [attDate, setAttDate] = useState(toToday);
  const [attStatus, setAttStatus] = useState('PRESENT');
  const [totalHours, setTotalHours] = useState('8.00');
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const [daysActive, setDaysActive] = useState('Mon,Tue,Wed,Thu,Fri,Sat');
  const [fromDate, setFromDate] = useState(toToday);
  const [toDate, setToDate] = useState(toToday);
  const [leaveType, setLeaveType] = useState('CASUAL');
  const [reason, setReason] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyRef = useRef<string | null>(null);

  useEffect(() => {
    if (isOpen && defaultBranch) setBranchId(defaultBranch);
    if (!isOpen) { setError(null); setStaffSearch(''); }
  }, [isOpen, defaultBranch]);

  const validBranch = UUID_RE.test(activeBranch);
  const staffQuery = useQuery<AdminStaffAttendanceStaffOption[]>({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.staffOptions({ branchId: activeBranch }),
    enabled: isOpen && validBranch,
    queryFn: async () => {
      const res = await fetchAdminStaffAttendanceStaffOptions(activeBranch);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });
  const shiftQuery = useQuery<AdminStaffAttendanceShiftOption[]>({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.shiftOptions({ branchId: activeBranch }),
    enabled: isOpen && validBranch,
    queryFn: async () => {
      const res = await fetchAdminStaffAttendanceShiftOptions(activeBranch);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const staffOptions = useMemo(() => staffQuery.data ?? [], [staffQuery.data]);
  const shiftOptions = useMemo(() => shiftQuery.data ?? [], [shiftQuery.data]);
  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return staffOptions;
    return staffOptions.filter((s) => s.name.toLowerCase().includes(q) || (s.staffCode ?? '').toLowerCase().includes(q) || (s.roleLabel ?? '').toLowerCase().includes(q));
  }, [staffOptions, staffSearch]);
  const selectedShift = useMemo(() => shiftOptions.find((s) => s.id === selectedShiftId) ?? null, [shiftOptions, selectedShiftId]);

  const handleBranchChange = (nextBranch: string) => {
    setBranchId(nextBranch);
    setStaffId('');
    setSelectedShiftId('');
    setStaffSearch('');
    keyRef.current = null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!UUID_RE.test(activeBranch)) { setError('Select a valid branch.'); return; }
    if (!UUID_RE.test(staffId.trim())) { setError(tOr('CREATE_SELECT_STAFF', 'Select a valid staff member.')); return; }
    setIsPending(true);
    try {
      keyRef.current ??= createIdempotencyKey();
      let res: { success: boolean; message?: string };
      if (mode === 'attendance') {
        res = await markAdminStaffAttendance({
          branchId: activeBranch,
          staffId: staffId.trim(),
          attendanceDate: attDate,
          status: attStatus,
          totalHours: totalHours.trim() || '0',
          ...(selectedShift ? { shiftName: selectedShift.name, shiftType: selectedShift.name.slice(0, 32), shiftTiming: selectedShift.timing.slice(0, 64) } : {}),
        }, keyRef.current);
      } else if (mode === 'roster') {
        if (!selectedShift) { setError(tOr('CREATE_NO_SHIFTS_CONFIGURED', 'Select an active shift configured in Settings.')); return; }
        const days = daysActive.split(',').map((d) => d.trim()).filter(Boolean).slice(0, 7);
        if (days.length === 0) { setError('Provide at least one active day.'); return; }
        res = await createAdminStaffRoster({ branchId: activeBranch, staffId: staffId.trim(), shiftType: selectedShift.name.slice(0, 32), timing: (selectedShift.timing || '—').slice(0, 64), daysActive: days }, keyRef.current);
      } else {
        if (!fromDate || !toDate || fromDate > toDate) { setError('Leave end date must be on or after start date.'); return; }
        const diffDays = Math.floor((Date.parse(toDate) - Date.parse(fromDate)) / 86_400_000) + 1;
        res = await createAdminStaffLeave({ branchId: activeBranch, staffId: staffId.trim(), fromDate, toDate, leaveType, daysCount: Math.max(1, diffDays), reason: reason.trim() }, keyRef.current);
      }
      if (!res.success) { setError(res.message?.trim() || 'Request failed.'); return; }
      keyRef.current = null;
      setStaffId(''); setSelectedShiftId(''); setReason(''); setStaffSearch('');
      toast.success(mode === 'attendance' ? 'Attendance marked.' : mode === 'roster' ? 'Roster slot created.' : 'Leave request submitted.', { id: 'admin-staff-att-create' });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o && !isPending) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Create Attendance / Roster / Leave</DialogTitle></DialogHeader>
        <div className="flex gap-1 rounded-lg bg-surface-highlight p-1 border border-border">
          {(['attendance', 'roster', 'leave'] as const).map((tab) => (
            <button key={tab} type="button" onClick={() => { setMode(tab); setError(null); keyRef.current = null; }} className={`flex-1 min-h-11 rounded-md text-xs font-semibold capitalize ${mode === tab ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}>{tab}</button>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          {error ? <p role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">{error}</p> : null}
          <div>
            <label htmlFor="att-c-branch" className="block text-xs font-semibold text-text-secondary">Branch *</label>
            <select id="att-c-branch" value={activeBranch} onChange={(e) => handleBranchChange(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary">
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="att-c-staff" className="block text-xs font-semibold text-text-secondary">Staff *</label>
            <input id="att-c-staff-search" name="staffSearch" type="text" value={staffSearch} onChange={(e) => setStaffSearch(e.target.value)} placeholder={tOr('CREATE_SEARCH_STAFF', 'Search staff...')} aria-label={tOr('CREATE_SEARCH_STAFF', 'Search staff...')} className="min-h-11 w-full rounded-md border border-border bg-input px-3 text-xs text-text-primary placeholder:text-text-secondary" />
            <select id="att-c-staff" required value={staffId} onChange={(e) => setStaffId(e.target.value)} disabled={staffQuery.isLoading} className="min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary">
              <option value="">{staffQuery.isLoading ? tOr('CREATE_LOADING_STAFF', 'Loading staff...') : tOr('CREATE_SELECT_STAFF', 'Select staff member')}</option>
              {filteredStaff.map((s) => <option key={s.id} value={s.id}>{`${s.name}${s.staffCode ? ` (${s.staffCode})` : ''}${s.roleLabel ? ` · ${s.roleLabel}` : ''}`}</option>)}
            </select>
            {!staffQuery.isLoading && staffOptions.length === 0 ? <p className="text-xs text-text-secondary">{tOr('CREATE_NO_STAFF_AVAILABLE', 'No active staff members found for this branch.')}</p> : null}
          </div>
          {mode === 'attendance' ? (
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div><label htmlFor="att-c-date" className="block text-xs font-semibold text-text-secondary">Date *</label><input id="att-c-date" type="date" max={toToday()} required value={attDate} onChange={(e) => setAttDate(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-sm text-text-primary" /></div>
                <div><label htmlFor="att-c-status" className="block text-xs font-semibold text-text-secondary">Status *</label><select id="att-c-status" value={attStatus} onChange={(e) => setAttStatus(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-sm text-text-primary">{['PRESENT', 'LATE', 'ABSENT', 'ON_LEAVE'].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
                <div><label htmlFor="att-c-hrs" className="block text-xs font-semibold text-text-secondary">Hours</label><input id="att-c-hrs" type="text" value={totalHours} onChange={(e) => setTotalHours(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-sm text-text-primary" /></div>
              </div>
              <div>
                <label htmlFor="att-c-shift" className="block text-xs font-semibold text-text-secondary">Shift</label>
                <select id="att-c-shift" value={selectedShiftId} onChange={(e) => setSelectedShiftId(e.target.value)} disabled={shiftQuery.isLoading || shiftOptions.length === 0} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary">
                  <option value="">{shiftQuery.isLoading ? tOr('CREATE_LOADING_SHIFTS', 'Loading shifts...') : shiftOptions.length === 0 ? '—' : tOr('CREATE_SELECT_SHIFT', 'Select shift (optional)')}</option>
                  {shiftOptions.map((sh) => <option key={sh.id} value={sh.id}>{sh.timing ? `${sh.name} (${sh.timing})` : sh.name}</option>)}
                </select>
              </div>
            </div>
          ) : mode === 'roster' ? (
            <div className="space-y-2">
              <div>
                <label htmlFor="att-r-shift" className="block text-xs font-semibold text-text-secondary">Shift *</label>
                <select id="att-r-shift" required value={selectedShiftId} onChange={(e) => setSelectedShiftId(e.target.value)} disabled={shiftQuery.isLoading || shiftOptions.length === 0} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary">
                  <option value="">{shiftQuery.isLoading ? tOr('CREATE_LOADING_SHIFTS', 'Loading shifts...') : shiftOptions.length === 0 ? '—' : tOr('CREATE_SELECT_SHIFT_REQUIRED', 'Select shift')}</option>
                  {shiftOptions.map((sh) => <option key={sh.id} value={sh.id}>{sh.timing ? `${sh.name} (${sh.timing})` : sh.name}</option>)}
                </select>
                {!shiftQuery.isLoading && shiftOptions.length === 0 ? (
                  <p className="mt-1 text-xs text-warning-text">
                    {tOr('CREATE_NO_SHIFTS_CONFIGURED', 'No active shifts configured in Settings.')}{' '}
                    <a href="/admin/admin_shifts/shifts_management" className="underline font-semibold text-primary-text hover:opacity-80">
                      Configure Shifts
                    </a>
                  </p>
                ) : null}
              </div>
              <div><label htmlFor="att-r-days" className="block text-xs font-semibold text-text-secondary">Days (comma-separated) *</label><input id="att-r-days" type="text" required value={daysActive} onChange={(e) => setDaysActive(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" /></div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <div><label htmlFor="att-l-from" className="block text-xs font-semibold text-text-secondary">From *</label><input id="att-l-from" type="date" required value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-xs text-text-primary" /></div>
                <div><label htmlFor="att-l-to" className="block text-xs font-semibold text-text-secondary">To *</label><input id="att-l-to" type="date" min={fromDate || undefined} required value={toDate} onChange={(e) => setToDate(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-xs text-text-primary" /></div>
                <div><label htmlFor="att-l-type" className="block text-xs font-semibold text-text-secondary">Type *</label><select id="att-l-type" value={leaveType} onChange={(e) => setLeaveType(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-xs text-text-primary">{['CASUAL', 'SICK', 'VACATION', 'EMERGENCY', 'UNPAID'].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div><label htmlFor="att-l-reason" className="block text-xs font-semibold text-text-secondary">Reason *</label><input id="att-l-reason" type="text" maxLength={255} required value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" /></div>
            </div>
          )}
          <DialogFooter className="gap-2 pt-2">
            <button type="button" disabled={isPending} onClick={onClose} className="min-h-11 rounded-md border border-border px-4 text-xs font-semibold text-text-primary hover:bg-surface-hover">Cancel</button>
            <button type="submit" disabled={isPending} className="min-h-11 rounded-md bg-primary px-4 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50">{isPending ? 'Saving...' : 'Submit'}</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default AdminStaffAttendanceCreateModal;

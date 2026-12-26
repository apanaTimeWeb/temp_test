'use client';
// RESPONSIBILITY: Owner-local tabbed modal to Mark Attendance, Create Roster Slot, and Submit Leave Request.

import {
  createAdminStaffLeave,
  createAdminStaffRoster,
  markAdminStaffAttendance,
} from '@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.api';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useEffect, useRef, useState } from 'react';

type CreateMode = 'attendance' | 'roster' | 'leave';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const toToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function AdminStaffAttendanceCreateModal({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) {
  const { selectedBranchId, branches: rawBranches } = useAdminBranch();
  const branches = Array.isArray(rawBranches) ? rawBranches : [];
  const defaultBranch = selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL' ? selectedBranchId : (branches[0]?.id ?? '');
  const [mode, setMode] = useState<CreateMode>('attendance');
  const [branchId, setBranchId] = useState(defaultBranch);
  useEffect(() => { if (isOpen && defaultBranch) setBranchId(defaultBranch); }, [isOpen, defaultBranch]);
  const [staffId, setStaffId] = useState('');
  const [attDate, setAttDate] = useState(toToday);
  const [attStatus, setAttStatus] = useState('PRESENT');
  const [totalHours, setTotalHours] = useState('8.00');
  const [shiftType, setShiftType] = useState('MORNING');
  const [timing, setTiming] = useState('07:00 AM - 03:00 PM');
  const [daysActive, setDaysActive] = useState('Mon,Tue,Wed,Thu,Fri,Sat');
  const [fromDate, setFromDate] = useState(toToday);
  const [toDate, setToDate] = useState(toToday);
  const [leaveType, setLeaveType] = useState('CASUAL');
  const [reason, setReason] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyRef = useRef<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const activeBranch = (branchId || defaultBranch).trim();
    if (!UUID_RE.test(activeBranch)) { setError('Select a valid branch.'); return; }
    if (!UUID_RE.test(staffId.trim())) { setError('Enter a valid staff UUID.'); return; }
    setIsPending(true);
    try {
      keyRef.current ??= createIdempotencyKey();
      let res: { success: boolean; message?: string };
      if (mode === 'attendance') {
        res = await markAdminStaffAttendance({ branchId: activeBranch, staffId: staffId.trim(), attendanceDate: attDate, status: attStatus, totalHours: totalHours.trim() || '0' }, keyRef.current);
      } else if (mode === 'roster') {
        const days = daysActive.split(',').map((d) => d.trim()).filter(Boolean).slice(0, 7);
        if (days.length === 0) { setError('Provide at least one active day.'); return; }
        res = await createAdminStaffRoster({ branchId: activeBranch, staffId: staffId.trim(), shiftType: shiftType.trim(), timing: timing.trim(), daysActive: days }, keyRef.current);
      } else {
        if (!fromDate || !toDate || fromDate > toDate) { setError('Leave end date must be on or after start date.'); return; }
        const diffDays = Math.floor((Date.parse(toDate) - Date.parse(fromDate)) / 86_400_000) + 1;
        res = await createAdminStaffLeave({ branchId: activeBranch, staffId: staffId.trim(), fromDate, toDate, leaveType, daysCount: Math.max(1, diffDays), reason: reason.trim() }, keyRef.current);
      }
      if (!res.success) { setError(res.message?.trim() || 'Request failed.'); return; }
      keyRef.current = null;
      setStaffId(''); setReason('');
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="att-c-branch" className="block text-xs font-semibold text-text-secondary">Branch *</label><select id="att-c-branch" value={branchId || defaultBranch} onChange={(e) => setBranchId(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary">{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div><label htmlFor="att-c-staff" className="block text-xs font-semibold text-text-secondary">Staff UUID *</label><input id="att-c-staff" type="text" required value={staffId} onChange={(e) => setStaffId(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary font-mono" /></div>
          </div>
          {mode === 'attendance' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><label htmlFor="att-c-date" className="block text-xs font-semibold text-text-secondary">Date *</label><input id="att-c-date" type="date" max={toToday()} required value={attDate} onChange={(e) => setAttDate(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-sm text-text-primary" /></div>
              <div><label htmlFor="att-c-status" className="block text-xs font-semibold text-text-secondary">Status *</label><select id="att-c-status" value={attStatus} onChange={(e) => setAttStatus(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-sm text-text-primary">{['PRESENT', 'LATE', 'ABSENT', 'ON_LEAVE'].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              <div><label htmlFor="att-c-hrs" className="block text-xs font-semibold text-text-secondary">Hours</label><input id="att-c-hrs" type="text" value={totalHours} onChange={(e) => setTotalHours(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-sm text-text-primary" /></div>
            </div>
          ) : mode === 'roster' ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-3">
                <div><label htmlFor="att-r-type" className="block text-xs font-semibold text-text-secondary">Shift Type *</label><input id="att-r-type" type="text" maxLength={32} required value={shiftType} onChange={(e) => setShiftType(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" /></div>
                <div><label htmlFor="att-r-time" className="block text-xs font-semibold text-text-secondary">Timing *</label><input id="att-r-time" type="text" maxLength={64} required value={timing} onChange={(e) => setTiming(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" /></div>
              </div>
              <div><label htmlFor="att-r-days" className="block text-xs font-semibold text-text-secondary">Days (comma-separated) *</label><input id="att-r-days" type="text" required value={daysActive} onChange={(e) => setDaysActive(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary" /></div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <div><label htmlFor="att-l-from" className="block text-xs font-semibold text-text-secondary">From *</label><input id="att-l-from" type="date" required value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-xs text-text-primary" /></div>
                <div><label htmlFor="att-l-to" className="block text-xs font-semibold text-text-secondary">To *</label><input id="att-l-to" type="date" required value={toDate} onChange={(e) => setToDate(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-input px-2 text-xs text-text-primary" /></div>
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

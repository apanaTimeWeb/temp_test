'use client';
// RESPONSIBILITY: Modal dialog for auditing seat occupancy history, especially for damage or theft incident investigations (e.g. past 1 month occupants of a specific seat).
import { Calendar,Check,Clock,Copy,Filter,Search,ShieldAlert,User,X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';
import type { ManagerSeatsHistoryRow } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/types/ManagerSeatsHistoryTypes';
import { formatHistoryIstIsoDate } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/utils/ManagerSeatsHistoryFormatting';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

export interface ManagerSeatsHistoryAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  seatOptions: string[];
  historyData: ManagerSeatsHistoryRow[];
  onApplySeatFilter: (seatNo: string, horizon: '30days' | 'all') => void;
  initialSeat?: string;
}

export function ManagerSeatsHistoryAuditModal({
  isOpen,
  onClose,
  seatOptions,
  historyData,
  onApplySeatFilter,
  initialSeat = '',
}: ManagerSeatsHistoryAuditModalProps) {
  const [selectedSeat, setSelectedSeat] = useState<string>(initialSeat || (seatOptions[0] ?? ''));
  const [timeHorizon, setTimeHorizon] = useState<'30days' | '7days' | '90days' | 'all'>('30days');
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);
  const dialogPanelRef = useRef<HTMLDivElement>(null);
  useModalScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogPanelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialSeat) {
      setSelectedSeat(initialSeat);
    } else if (!selectedSeat && seatOptions.length > 0) {
      setSelectedSeat(seatOptions[0]);
    }
  }, [isOpen, initialSeat, seatOptions, selectedSeat]);

  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  // Filter occupants by selected seat and time horizon
  const seatOccupants = useMemo(() => {
    if (!selectedSeat) return [];

    const now = new Date();
    let cutoffDate: Date | null = null;
    if (timeHorizon === '7days') {
      cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeHorizon === '30days') {
      cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (timeHorizon === '90days') {
      cutoffDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    }

    const cutoffStr = cutoffDate ? formatHistoryIstIsoDate(cutoffDate) : null;
    const q = studentSearch.trim().toLowerCase();

    return historyData
      .filter((row) => {
        if (row.seatNo !== selectedSeat) return false;
        if (cutoffStr) {
          const fromIso = /^\d{4}-\d{2}-\d{2}/.test(row.occupiedFrom) ? row.occupiedFrom.slice(0, 10) : '';
          const isOngoing =
            !row.occupiedTill ||
            row.occupiedTill === 'Present' ||
            !/^\d{4}-\d{2}-\d{2}/.test(row.occupiedTill);
          const tillIso = isOngoing ? '' : row.occupiedTill.slice(0, 10);
          const isWithinHorizon = isOngoing || tillIso >= cutoffStr || fromIso >= cutoffStr;
          if (!isWithinHorizon) return false;
        }
        if (q) {
          const matchName = row.studentName.toLowerCase().includes(q);
          const matchId = row.smartId.toLowerCase().includes(q);
          if (!matchName && !matchId) return false;
        }
        return true;
      })
      .sort((a, b) => b.occupiedFrom.localeCompare(a.occupiedFrom));
  }, [selectedSeat, timeHorizon, studentSearch, historyData]);

  if (!isOpen) return null;

  const handleCopyReport = async () => {
    if (seatOccupants.length === 0) {
      toast.error('No occupant records to copy.', { id: 'manager-seat-audit-copy-empty' });
      return;
    }
    const lines = [
      `SEAT INCIDENT AUDIT REPORT`,
      `Seat: ${selectedSeat}`,
      `Period: ${timeHorizon === '30days' ? 'Past 1 Month (30 Days)' : timeHorizon === '7days' ? 'Past 7 Days' : timeHorizon === '90days' ? 'Past 90 Days' : 'All Time'}`,
      `Total Occupants Found: ${seatOccupants.length}`,
      `Generated: ${new Date().toLocaleString()}`,
      `----------------------------------------`,
      ...seatOccupants.map(
        (o, i) =>
          `${i + 1}. ${o.studentName || '—'} (${o.smartId || '—'}) | Shift: ${o.shift || '—'} | Dates: ${o.occupiedFrom} to ${o.occupiedTill || 'Ongoing'} | Reason: ${o.reason}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      toast.success('Audit report copied to clipboard', { id: 'manager-seat-audit-copy-success' });
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => { setCopied(false); copyTimerRef.current = null; }, 2000);
    } catch {
      toast.error('Clipboard access denied. Please copy the report manually.', { id: 'manager-seat-audit-copy-error' });
    }
  };

  const handleApplyFilter = () => {
    onApplySeatFilter(selectedSeat, timeHorizon === '30days' ? '30days' : 'all');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-seat-audit-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4 overflow-y-auto backdrop-blur-sm motion-safe:animate-in fade-in"
      onClick={onClose}
    >
      <div
        ref={dialogPanelRef}
        tabIndex={-1}
        className="w-full max-w-2xl rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-warning-bg text-warning-text flex items-center justify-center shrink-0">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h2 id="manager-seat-audit-title" className="text-base font-bold text-text-primary">Seat Incident & Audit Investigation</h2>
              <p className="text-xs text-text-secondary mt-0.5">Audit past occupants of a seat for damage, theft complaints, or disciplinary review</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="inline-flex min-h-11 min-w-11 items-center justify-center p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer" aria-label="Close"><X size={18} /></button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-border bg-surface">
          <div className="space-y-1">
            <label htmlFor="audit-seat-select" className="text-xs font-bold text-text-secondary uppercase tracking-wider">Investigate Seat</label>
            <SearchableCombobox id="audit-seat-select" data-testid="manager-audit-seat-select" options={seatOptions.map((s): ComboboxOption => ({ value: s, label: `Seat ${s}` }))} value={selectedSeat} onChange={setSelectedSeat} placeholder="Select seat..." searchPlaceholder="Search seat..." clearable={false} countLabel="seats" />
          </div>

          <div className="space-y-1">
            <label htmlFor="audit-horizon-select" className="text-xs font-bold text-text-secondary uppercase tracking-wider">Audit Time Horizon</label>
            <select id="audit-horizon-select" name="timeHorizon" data-testid="manager-audit-horizon-select" value={timeHorizon} onChange={(e) => setTimeHorizon(e.target.value as '30days' | '7days' | '90days' | 'all')} className="w-full min-h-11 px-2.5 rounded-lg border border-border bg-card text-text-primary text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer">
              <option value="30days">🗓️ Past 1 Month (30 Days)</option>
              <option value="7days">⚡ Past 7 Days</option>
              <option value="90days">📅 Past 3 Months (90 Days)</option>
              <option value="all">♾️ All Recorded Time</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="audit-student-search" className="text-xs font-bold text-text-secondary uppercase tracking-wider">Filter By Student Name</label>
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
              <input maxLength={100} id="audit-student-search" name="studentSearch" data-testid="manager-audit-student-search" type="text" placeholder="Search student..." value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} className="w-full min-h-11 pl-7 pr-2.5 rounded-lg border border-border bg-card text-text-primary text-xs placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs px-1">
          <div className="flex items-center gap-2">
            <span className="font-bold text-text-primary">Occupancy Roster:</span>
            <span className="px-2 py-0.5 rounded-full bg-warning-bg text-warning-text font-semibold text-xs border border-warning">
              {seatOccupants.length} student{seatOccupants.length === 1 ? '' : 's'} on Seat {selectedSeat}
            </span>
          </div>
          <button type="button" data-testid="manager-audit-copy-report-btn" onClick={() => { void handleCopyReport(); }} className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer">
            {copied ? <Check size={13} className="text-success-text" /> : <Copy size={13} />}
            <span>{copied ? 'Copied' : 'Copy Audit Report'}</span>
          </button>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {seatOccupants.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-border text-center space-y-1">
              <p className="text-text-secondary text-xs">No students found on Seat {selectedSeat} within the selected audit period.</p>
              <p className="text-xs text-text-secondary">Try switching the time horizon to &quot;Past 3 Months&quot; or &quot;All Recorded Time&quot;.</p>
            </div>
          ) : (
            seatOccupants.map((occ, idx) => (
              <div key={occ.id || `${occ.seatNo}-${occ.smartId}-${occ.occupiedFrom}-${idx}`} className="p-3 rounded-xl border border-border bg-surface hover:border-primary motion-safe:transition-colors space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-primary-subtle text-text-primary flex items-center justify-center shrink-0"><User size={14} /></div>
                    <div>
                      <span className="font-bold text-text-primary text-xs block leading-tight">{occ.studentName}</span>
                      <span className="font-mono text-xs text-text-secondary">ID: {occ.smartId} · Shift: <strong className="text-text-primary">{occ.shift}</strong></span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-card border border-border text-text-secondary">{occ.reason}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between text-xs text-text-secondary pt-1 border-t border-border">
                  <span className="flex items-center gap-1 font-mono"><Calendar size={11} className="text-text-secondary" />{occ.occupiedFrom} → {occ.occupiedTill || 'Ongoing'}</span>
                  <span className="flex items-center gap-1 font-mono"><Clock size={11} className="text-text-secondary" />Duration: {occ.duration}</span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <p className="text-xs text-text-secondary hidden sm:block">Quickly isolate this seat and timeframe in the main history table.</p>
          <div className="flex items-center gap-2 ml-auto">
            <button type="button" onClick={onClose} className="min-h-11 px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer">Close</button>
            <button type="button" data-testid="manager-audit-apply-filter-btn" onClick={handleApplyFilter} className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-primary text-on-primary hover:opacity-90 motion-safe:transition-all shadow-sm cursor-pointer">
              <Filter size={13} /><span>Filter Main Table to Seat {selectedSeat}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
export default ManagerSeatsHistoryAuditModal;

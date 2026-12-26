'use client';

import type { AdminFinanceAutoSuspendSuspendedStudent } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import { formatAdminFinanceAutoSuspendCurrency } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/formatAdminFinanceAutoSuspendCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { AlertOctagon, CheckCircle2, Info, Lock, QrCode, Unlock, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

const SHIFT_LABEL_KEYS: Record<string, string> = {
  Morning: 'SHIFT_MORNING',
  Afternoon: 'SHIFT_AFTERNOON',
  Evening: 'SHIFT_EVENING',
  Night: 'SHIFT_NIGHT',
  'Full Day': 'SHIFT_FULL_DAY',
};

export interface AdminFinanceAutoSuspendKioskModalProps {
  isOpen: boolean;
  onClose: () => void;
  suspendedStudents: AdminFinanceAutoSuspendSuspendedStudent[];
  initialStudent?: AdminFinanceAutoSuspendSuspendedStudent | null;
}

export function AdminFinanceAutoSuspendKioskModal({
  isOpen,
  onClose,
  suspendedStudents,
  initialStudent,
}: AdminFinanceAutoSuspendKioskModalProps) {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');
  const tl = (k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f);
  const formatShift = (shift: string) => (SHIFT_LABEL_KEYS[shift] ? t(SHIFT_LABEL_KEYS[shift]) : shift);
  const [selectedStudentId, setSelectedStudentId] = useState<number | string>(
    initialStudent ? initialStudent.id : suspendedStudents[0]?.id || '',
  );
  const [scanResult, setScanResult] = useState<'idle' | 'denied' | 'granted'>('idle');
  const [scannedStudent, setScannedStudent] = useState<AdminFinanceAutoSuspendSuspendedStudent | null>(null);

  const initialId = initialStudent?.id;
  useEffect(() => {
    if (!isOpen) return;
    setSelectedStudentId(initialId ?? suspendedStudents[0]?.id ?? '');
    setScanResult('idle');
    setScannedStudent(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialId]);

  const playAlertBuzzer = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.setValueAtTime(220, ctx.currentTime + 0.15);
        osc.frequency.setValueAtTime(440, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      }
    } catch {
      // AudioContext unavailable in headless testing environment
    }
  };

  const handleSimulateScan = () => {
    if (String(selectedStudentId) === 'active-student-test') {
      setScanResult('granted');
      setScannedStudent(null);
      return;
    }

    const matched = suspendedStudents.find((s) => String(s.id) === String(selectedStudentId));
    if (matched) {
      setScanResult('denied');
      setScannedStudent(matched);
      playAlertBuzzer();
    } else {
      setScanResult('granted');
      setScannedStudent(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent
        data-testid="gate-qr-kiosk-modal"
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-5 text-text-primary"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-danger-bg text-danger-text border border-danger">
              <QrCode size={20} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-text-primary">
                {t('TEST_GATE_KIOSK')}
              </DialogTitle>
              <p className="text-xs text-text-secondary">
                {tl('KIOSK_SUBTITLE', 'Simulate gate scanner behavior when a suspended defaulter scans their Smart Card / QR.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tl('KIOSK_CLOSE_BTN', 'Close Simulator')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary p-1.5 rounded-lg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div
          data-testid="kiosk-simulation-banner"
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-warning bg-warning-bg px-3.5 py-2.5 text-xs text-warning-text"
        >
          <Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-bold">{t('KIOSK_SIMULATION_BADGE')}</p>
            <p className="opacity-90 leading-relaxed">
              {t('KIOSK_SIMULATION_DESC')}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="student-scan-select" className="text-xs font-semibold text-text-secondary">
              {tl('KIOSK_SELECT_LABEL', 'Select Student to Simulate at Gate Scanner')}
            </label>
            <SearchableCombobox
              id="student-scan-select"
              options={[
                ...suspendedStudents.map((s): ComboboxOption => ({
                  value: String(s.id),
                  label: `${s.studentName} (${s.smartId})`,
                  subLabel: `${t('SEAT_PREFIX', { seat: s.seat })} · ${t('DAYS_DUE_BADGE', { days: s.daysOverdue })}`,
                })),
                { value: 'active-student-test', label: tl('KIOSK_ACTIVE_MEMBER_OPT', 'Regular Active Member (Dues Cleared)') },
              ]}
              value={String(selectedStudentId)}
              onChange={(val) => {
                setSelectedStudentId(val);
                setScanResult('idle');
              }}
              placeholder={tl('KIOSK_SELECT_PH', 'Select student...')}
              searchPlaceholder={tl('KIOSK_SEARCH_PH', 'Search student by name or ID...')}
              clearable={false}
              countLabel={tl('KIOSK_COUNT_LABEL', 'students')}
            />
          </div>

          <button
            type="button"
            data-testid="kiosk-simulate-scan-btn"
            onClick={handleSimulateScan}
            className="min-h-11 w-full py-2.5 rounded-xl text-xs font-bold text-on-primary bg-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card cursor-pointer flex items-center justify-center gap-2"
          >
            <QrCode size={15} aria-hidden="true" />
            <span>{t('TEST_SCAN')}</span>
          </button>

          {scanResult === 'denied' && scannedStudent && (
            <div data-testid="kiosk-access-denied-box" className="p-5 rounded-2xl bg-danger-bg border-2 border-danger text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-card text-danger-text flex items-center justify-center border border-danger">
                <Lock size={28} aria-hidden="true" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-danger text-on-danger shadow-card">
                  <AlertOctagon size={13} aria-hidden="true" />
                  {tl('KIOSK_DENIED_BADGE', 'Access Denied • Turnstile Locked')}
                </span>
                <h3 className="text-lg font-black text-danger-text mt-2">{tl('KIOSK_DENIED_HEADING', 'SEAT ACCESS SUSPENDED')}</h3>
                <p className="text-xs text-text-secondary mt-1">
                  {tl('KIOSK_DENIED_DESC', `Dear ${scannedStudent.studentName} (${scannedStudent.smartId}), your library seat ${scannedStudent.seat} is locked due to ${scannedStudent.daysOverdue} days unpaid overdue fee.`, {
                    name: scannedStudent.studentName, smartId: scannedStudent.smartId, seat: scannedStudent.seat, days: scannedStudent.daysOverdue,
                  })}
                </p>
              </div>

              <div className="bg-card border border-border p-3 rounded-xl text-xs space-y-1 text-start">
                <div className="flex justify-between"><span className="text-text-secondary">{t('COL_STUDENT')}:</span><span className="font-bold text-text-primary">{scannedStudent.studentName}</span></div>
                <div className="flex justify-between"><span className="text-text-secondary">Smart ID:</span><span className="font-mono text-text-primary">{scannedStudent.smartId}</span></div>
                <div className="flex justify-between"><span className="text-text-secondary">{t('COL_SEAT_SHIFT')}:</span><span className="font-bold text-text-primary">{t('SEAT_PREFIX', { seat: scannedStudent.seat })} ({formatShift(scannedStudent.shift)})</span></div>
                <div className="flex justify-between"><span className="text-text-secondary">{t('COL_DUES')}:</span><span className="font-bold text-danger-text tabular-nums">{formatAdminFinanceAutoSuspendCurrency(scannedStudent.duesAmount, 0, scannedStudent.currency)}</span></div>
                <div className="flex justify-between"><span className="text-text-secondary">{t('COL_BRANCH')}:</span><span className="text-text-primary">{scannedStudent.branch}</span></div>
              </div>

              <p className="text-xs text-danger-text font-medium italic">
                {tl('KIOSK_DENIED_FOOTNOTE', '* Turnstile gate buzzer sounding. Please visit front desk to clear dues and restore access.')}
              </p>
            </div>
          )}

          {scanResult === 'granted' && (
            <div data-testid="kiosk-access-granted-box" className="p-5 rounded-2xl bg-success-bg border-2 border-success text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-card text-success-text flex items-center justify-center border border-success">
                <Unlock size={28} aria-hidden="true" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-success text-on-success shadow-card">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  {tl('KIOSK_GRANTED_BADGE', 'Access Granted • Turnstile Unlocked')}
                </span>
                <h3 className="text-lg font-black text-success-text mt-2">{tl('KIOSK_GRANTED_HEADING', 'WELCOME TO THE LIBRARY')}</h3>
                <p className="text-xs text-text-secondary mt-1">{tl('KIOSK_GRANTED_DESC', 'Active subscription verified. Turnstile gate opened successfully.')}</p>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-border">
          <button type="button" onClick={onClose} className="min-h-11 px-4 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            {tl('KIOSK_CLOSE_BTN', 'Close Simulator')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

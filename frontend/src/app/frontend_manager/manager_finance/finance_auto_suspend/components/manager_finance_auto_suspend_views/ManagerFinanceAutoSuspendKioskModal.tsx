'use client';

import { checkManagerAutoSuspendKioskAccess } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/api/manager_finance_auto_suspend.api';
import type { ManagerFinanceAutoSuspendKioskCheckResult } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/schemas/ManagerFinanceAutoSuspendApiSchema';
import type { ManagerFinanceAutoSuspendSuspendedStudent as SuspendedStudent } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import type { ApiResponse } from '@/lib/api';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { AlertOctagon, CheckCircle2, Loader2, Lock, QrCode, Unlock, Volume2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useState } from 'react';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ManagerFinanceAutoSuspendKioskModalProps {
  isOpen: boolean;
  onClose: () => void;
  suspendedStudents: SuspendedStudent[];
  initialStudent?: SuspendedStudent | null;
  onCheckGate?: (memberId: string) => Promise<ApiResponse<ManagerFinanceAutoSuspendKioskCheckResult>>;
}

export default function ManagerFinanceAutoSuspendKioskModal({
  isOpen,
  onClose,
  suspendedStudents,
  initialStudent,
  onCheckGate,
}: ManagerFinanceAutoSuspendKioskModalProps) {
  const tManagerUi = useTranslations('manager.manager_auto_suspend.ui');
  const titleId = useId();
  const [selectedStudentId, setSelectedStudentId] = useState<number | string>(
    initialStudent ? initialStudent.id : suspendedStudents[0]?.id || '',
  );
  const [scanResult, setScanResult] = useState<'idle' | 'checking' | 'denied' | 'granted' | 'error'>('idle');
  const [scannedStudent, setScannedStudent] = useState<SuspendedStudent | null>(null);
  const [gateResult, setGateResult] = useState<ManagerFinanceAutoSuspendKioskCheckResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedStudentId(initialStudent ? initialStudent.id : suspendedStudents[0]?.id || '');
    setScanResult('idle');
    setScannedStudent(null);
    setGateResult(null);
    setErrorMessage(null);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, initialStudent, suspendedStudents, onClose]);

  if (!isOpen) return null;

  const playAlertBuzzer = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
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
    } catch {
      // AudioContext unavailable in headless testing environment
    }
  };

  const handleGateScan = async () => {
    const matched = suspendedStudents.find((s) => String(s.id) === String(selectedStudentId));
    if (!matched) return;
    const memberId = matched.backendId ?? String(matched.id);
    if (!onCheckGate && !UUID_RE.test(memberId)) {
      setScannedStudent(matched);
      setGateResult(null);
      setErrorMessage(tManagerUi('kiosk_error_invalid_id'));
      setScanResult('error');
      return;
    }

    setScannedStudent(matched);
    setGateResult(null);
    setErrorMessage(null);
    setScanResult('checking');

    try {
      const checker = onCheckGate ?? checkManagerAutoSuspendKioskAccess;
      const res = await checker(memberId);
      if (!res.success) {
        setErrorMessage(resolveSafeApiErrorMessage(res.message, res.statusCode, tManagerUi('kiosk_error_generic')));
        setScanResult('error');
        return;
      }
      setGateResult(res.data);
      if (res.data.allowed) {
        setScanResult('granted');
      } else {
        setScanResult('denied');
        playAlertBuzzer();
      }
    } catch {
      setErrorMessage(tManagerUi('kiosk_error_generic'));
      setScanResult('error');
    }
  };

  const reasonLabel = (reason?: string | null) => {
    switch (reason) {
      case 'BLACKLISTED': return tManagerUi('kiosk_reason_blacklisted');
      case 'MEMBER_BLOCKED': return tManagerUi('kiosk_reason_blocked');
      case 'MEMBER_SUSPENDED': return tManagerUi('kiosk_reason_suspended');
      case 'MEMBERSHIP_EXPIRED': return tManagerUi('kiosk_reason_expired');
      case 'PAYMENT_PROMISE_EXEMPTION': return tManagerUi('kiosk_reason_promise_exemption');
      case 'ACTIVE_ACCESS_GRANTED': return tManagerUi('kiosk_granted_subtitle');
      default: return tManagerUi('kiosk_denied_subtitle');
    }
  };

  const hasSelection = suspendedStudents.some((s) => String(s.id) === String(selectedStudentId));

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4 motion-safe:animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="gate-qr-kiosk-modal"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5 motion-safe:animate-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-danger-bg text-danger-text"><QrCode size={18} aria-hidden="true" /></div>
            <div>
              <h2 id={titleId} className="text-base font-bold text-text-primary">{tManagerUi('kiosk_modal_title')}</h2>
              <p className="text-xs text-text-secondary">{tManagerUi('kiosk_modal_subtitle')}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={tManagerUi('close')} className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2 text-xs">
          <label className="font-bold text-text-primary block">{tManagerUi('kiosk_select_label')}</label>
          <div className="flex gap-2 items-center">
            <div className="flex-1 min-w-0">
              <SearchableCombobox
                data-testid="kiosk-student-select"
                options={suspendedStudents.map((s): ComboboxOption => {
                  const isBlocked = !s.status || s.status === 'SUSPENDED' || s.status === 'EXPIRED' || s.status === 'BLOCKED';
                  return {
                    value: String(s.id),
                    label: `${s.studentName} (${s.smartId})`,
                    subLabel: isBlocked
                      ? tManagerUi('kiosk_suspended_option_sub', { days: s.daysOverdue, seat: s.seat })
                      : tManagerUi('kiosk_active_option_sub', { status: s.status ?? 'ACTIVE', seat: s.seat }),
                  };
                })}
                value={String(selectedStudentId)}
                onChange={(val) => {
                  setSelectedStudentId(val);
                  setScanResult('idle');
                  setGateResult(null);
                  setErrorMessage(null);
                }}
                placeholder={tManagerUi('kiosk_select_placeholder')}
                searchPlaceholder={tManagerUi('kiosk_search_placeholder')}
                clearable={false}
                countLabel={tManagerUi('students')}
              />
            </div>

            <button
              type="button"
              data-testid="simulate-kiosk-scan-btn"
              disabled={!hasSelection || scanResult === 'checking'}
              onClick={() => void handleGateScan()}
              className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-primary text-on-primary hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {scanResult === 'checking' && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{scanResult === 'checking' ? tManagerUi('kiosk_checking_btn') : tManagerUi('kiosk_scan_btn')}</span>
            </button>
          </div>
          {suspendedStudents.length === 0 && (
            <p data-testid="kiosk-no-students-hint" className="text-xs text-text-secondary">{tManagerUi('kiosk_no_students_hint')}</p>
          )}
        </div>

        <div className="rounded-2xl border border-border overflow-hidden shadow-inner">
          {scanResult === 'idle' && (
            <div className="p-10 flex flex-col items-center justify-center text-center space-y-3 bg-surface-highlight">
              <div className="w-16 h-16 rounded-full bg-card border border-border flex items-center justify-center text-text-secondary"><QrCode size={32} aria-hidden="true" /></div>
              <p className="text-sm font-bold text-text-primary">{tManagerUi('kiosk_ready_title')}</p>
              <p className="text-xs text-text-secondary max-w-xs">{tManagerUi('kiosk_ready_subtitle')}</p>
            </div>
          )}

          {scanResult === 'checking' && (
            <div data-testid="kiosk-checking-screen" className="p-10 flex flex-col items-center justify-center text-center space-y-3 bg-surface-highlight">
              <Loader2 size={32} className="text-primary-text motion-safe:animate-spin" aria-hidden="true" />
              <p className="text-sm font-bold text-text-primary">{tManagerUi('kiosk_checking_title')}</p>
            </div>
          )}

          {scanResult === 'error' && (
            <div data-testid="kiosk-error-screen" role="alert" className="p-8 flex flex-col items-center justify-center text-center space-y-3 bg-warning-bg text-warning-text">
              <AlertOctagon size={36} aria-hidden="true" />
              <p className="text-sm font-bold">{tManagerUi('kiosk_error_title')}</p>
              <p className="text-xs max-w-xs">{errorMessage || tManagerUi('kiosk_error_generic')}</p>
            </div>
          )}

          {scanResult === 'denied' && (
            <div data-testid="kiosk-access-denied-screen" className="p-8 flex flex-col items-center justify-center text-center space-y-4 bg-danger text-on-danger">
              <div className="w-20 h-20 rounded-full bg-card border-4 border-danger flex items-center justify-center text-danger-text shadow-lg">
                <AlertOctagon size={48} className="stroke-[2.5]" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-2xl font-black tracking-wider uppercase text-on-danger drop-shadow">{tManagerUi('kiosk_denied_title')}</h3>
                <p className="text-xs font-semibold text-on-danger">{reasonLabel(gateResult?.reason)}</p>
              </div>
              {scannedStudent && (
                <div className="w-full bg-overlay rounded-xl p-3 space-y-1 text-xs text-left text-text-primary border border-border">
                  <div className="flex justify-between"><span>{tManagerUi('student')}:</span><span className="font-bold">{scannedStudent.studentName} ({scannedStudent.smartId})</span></div>
                  <div className="flex justify-between"><span>{tManagerUi('seat')}:</span><span className="font-bold">{scannedStudent.seat}</span></div>
                  <div className="flex justify-between"><span>{tManagerUi('days_overdue')}:</span><span className="font-bold">{tManagerUi('kiosk_overdue_days_val', { days: gateResult?.daysOverdue ?? scannedStudent.daysOverdue })}</span></div>
                  <div className="flex justify-between items-center pt-1 border-t border-border">
                    <span>{tManagerUi('kiosk_hardware_lock')}:</span>
                    <span className="font-bold text-danger-text flex items-center gap-1"><Lock size={12} aria-hidden="true" /> {tManagerUi('kiosk_flap_barred')}</span>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-2 text-xs font-bold text-danger-text bg-card px-3 py-1.5 rounded-full">
                <Volume2 size={14} className="motion-safe:animate-bounce" aria-hidden="true" />
                <span>{tManagerUi('kiosk_buzzer_ringing')}</span>
              </div>
            </div>
          )}

          {scanResult === 'granted' && (
            <div data-testid="kiosk-access-granted-screen" className="p-8 flex flex-col items-center justify-center text-center space-y-4 bg-success text-on-success">
              <div className="w-20 h-20 rounded-full bg-card border-4 border-success flex items-center justify-center text-success-text shadow-lg">
                <CheckCircle2 size={48} className="stroke-[2.5]" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-2xl font-black tracking-wider uppercase text-on-success">{tManagerUi('kiosk_granted_title')}</h3>
                <p className="text-xs font-semibold text-on-success">{reasonLabel(gateResult?.reason)}</p>
                {gateResult?.hasActivePaymentPromise && (
                  <p className="text-xs font-bold text-warning-text bg-card px-2.5 py-1 rounded-full inline-block mt-1">
                    {tManagerUi('payment_promise_active_hint')}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-success-text bg-card px-3 py-1.5 rounded-full">
                <Unlock size={14} aria-hidden="true" />
                <span>{tManagerUi('kiosk_flap_opened')}</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-border">
          <button type="button" onClick={onClose} className="mgr-btn-ghost text-xs">{tManagerUi('kiosk_close_btn')}</button>
        </div>
      </div>
    </div>
  );
}

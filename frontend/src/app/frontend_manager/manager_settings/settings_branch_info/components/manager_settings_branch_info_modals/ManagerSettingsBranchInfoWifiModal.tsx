'use client';

import { ManagerSettingsBranchInfoStandeePreview } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_modals/ManagerSettingsBranchInfoStandeePreview';
import { ManagerSettingsBranchInfoWifiCredentialsCard } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_modals/ManagerSettingsBranchInfoWifiCredentialsCard';
import '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_styles/ManagerSettingsBranchInfoStyles.css';
import {
  copyTextSafe,
  downloadSvgElement,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoClipboard';
import {
  canGenerateWifiQr,
  formatWifiQrPayload,
  generateQrMatrix,
  generateQrSvgPath,
  type WifiQrSecurity,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoWifiQr';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Copy, Download, Info, Printer, ShieldCheck, Smartphone, Wifi, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export interface ManagerSettingsBranchInfoWifiModalProps {
  isOpen: boolean;
  onClose: () => void;
  branchName: string;
  branchCode: string;
  managerName?: string;
  managerPhone?: string;
  initialSsid: string;
  initialPassword?: string;
  initialSecurity?: WifiQrSecurity;
  initialFrequency?: string;
  isSaving?: boolean;
  onUpdateWifi?: (updated: { ssid: string; password: string; security: WifiQrSecurity }) => void | boolean | Promise<void | boolean>;
}

/** Accessible printable standee modal with honest save/clipboard error handling and safe QR generation. */
export function ManagerSettingsBranchInfoWifiModal({
  isOpen,
  onClose,
  branchName,
  branchCode,
  managerName,
  initialSsid,
  initialPassword = '',
  initialSecurity = 'WPA',
  initialFrequency = '',
  isSaving = false,
  onUpdateWifi,
}: ManagerSettingsBranchInfoWifiModalProps) {
  const tUi = useTranslations('manager.manager_branch_info.ui');
  const [ssid, setSsid] = useState(initialSsid);
  const [password, setPassword] = useState(initialPassword);
  const [security, setSecurity] = useState<WifiQrSecurity>(initialSecurity);
  const [showPassword, setShowPassword] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dialogPanelRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const printTimerRef = useRef<number | null>(null);

  useModalScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogPanelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [isOpen, isSaving, onClose]);

  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current);
  }, []);

  useEffect(() => {
    setSsid(initialSsid);
    setPassword(initialPassword);
    setSecurity(initialSecurity);
  }, [initialSsid, initialPassword, initialSecurity, isOpen]);

  const qrState = useMemo<{ viewBox: string; path: string; error: string | null }>(() => {
    if (!canGenerateWifiQr({ ssid, password, security })) {
      return { viewBox: '', path: '', error: tUi('wifi_qr_unavailable') };
    }
    try {
      const payload = formatWifiQrPayload({ ssid, password, security });
      if (!payload) return { viewBox: '', path: '', error: tUi('wifi_qr_unavailable') };
      const { viewBox, path } = generateQrSvgPath(generateQrMatrix(payload, 'M'), 3);
      return { viewBox, path, error: null };
    } catch {
      return { viewBox: '', path: '', error: tUi('wifi_qr_too_long') };
    }
  }, [ssid, password, security, tUi]);

  if (!isOpen) return null;

  const handleCopy = async (text: string, label: string, key: string) => {
    const ok = await copyTextSafe(text, {
      unavailable: tUi('clipboard_unavailable'),
      failed: tUi('clipboard_failed'),
      success: tUi('copied_label', { label }),
      toastId: `wifi-copy-${key}`,
    });
    if (!ok) return;
    setCopiedKey(key);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const handleCopyShareText = () => {
    const text = [
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      `📶 ${branchName || '—'} — ${tUi('student_wifi_connect')}`,
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      `• ${tUi('wifi_ssid')}: ${ssid || '—'}`,
      `• ${tUi('wifi_password')}: ${password || '—'}`,
      `• ${tUi('security_label')}: ${security}`,
      `• ${tUi('frequency_label')}: ${initialFrequency || '—'}`,
      `💡 ${tUi('scan_to_connect')}`,
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    ].join('\n');
    void copyTextSafe(text, {
      unavailable: tUi('clipboard_unavailable'),
      failed: tUi('clipboard_failed'),
      success: tUi('wifi_share_copied'),
      toastId: 'copy-wifi-share',
    });
  };

  const handlePrintStandee = () => {
    toast.info(tUi('preparing_print'), { id: 'print-standee' });
    if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current);
    printTimerRef.current = window.setTimeout(() => {
      printTimerRef.current = null;
      window.print();
    }, 150);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ssid.trim()) {
      toast.error(tUi('wifi_ssid_required'), { id: 'wifi-config-ssid-error' });
      return;
    }
    if (security !== 'nopass' && !password.trim()) {
      toast.error(tUi('wifi_password_required'), { id: 'wifi-config-pwd-error' });
      return;
    }
    if (!onUpdateWifi) {
      setIsEditing(false);
      return;
    }
    const nextPassword = security === 'nopass' ? '' : password;
    const ok = await onUpdateWifi({ ssid: ssid.trim(), password: nextPassword, security });
    if (ok === false) return;
    setPassword(nextPassword);
    setIsEditing(false);
  };

  const handleResetEdit = () => {
    setSsid(initialSsid);
    setPassword(initialPassword);
    setSecurity(initialSecurity);
    setIsEditing(false);
  };

  const connectSteps = [
    { step: 1, text: tUi('connect_step_1'), badgeCls: 'bg-info-bg text-info-text' },
    { step: 2, text: tUi('connect_step_2'), badgeCls: 'bg-warning-bg text-warning-text' },
    { step: 3, text: tUi('connect_step_3'), badgeCls: 'bg-success-bg text-success-text' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tUi('wifi_modal_title')}
      data-testid="manager_settings_branch_info-wifi-modal"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-page/80 backdrop-blur-md overflow-y-auto no-print"
      onClick={() => { if (!isSaving) onClose(); }}
    >
      <div
        ref={dialogPanelRef}
        tabIndex={-1}
        className="mgr-wifi-modal-surface relative w-full max-w-4xl rounded-2xl border text-text-primary shadow-2xl overflow-hidden my-auto focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mgr-wifi-modal-header flex items-center justify-between px-5 py-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-warning-bg border border-warning text-warning-text flex items-center justify-center shadow-sm"><Wifi size={20} /></div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-text-primary tracking-tight">{tUi('wifi_modal_title')}</h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" />{tUi('front_desk_standee_badge')}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">{tUi('student_wifi_subtitle')}</p>
            </div>
          </div>
          <button type="button" data-testid="manager_settings_branch_info-modal-btn-close" onClick={onClose} className="min-h-11 min-w-11 w-11 h-11 rounded-lg bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary flex items-center justify-center motion-safe:transition-colors cursor-pointer" title={tUi('close_modal')} aria-label={tUi('close_modal')}><X size={18} /></button>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <ManagerSettingsBranchInfoStandeePreview
            svgRef={svgRef} branchName={branchName} branchCode={branchCode} managerName={managerName}
            ssid={ssid} password={password} security={security} initialFrequency={initialFrequency}
            viewBox={qrState.viewBox} path={qrState.path} qrError={qrState.error}
          />
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button type="button" data-testid="manager_settings_branch_info-modal-btn-print" onClick={handlePrintStandee} className="min-h-11 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-primary hover:bg-primary-hover border border-primary text-on-primary font-bold text-xs motion-safe:transition-all shadow-md cursor-pointer">
                <Printer size={15} /><span>{tUi('print_standee')}</span>
              </button>
              <button
                type="button" data-testid="manager_settings_branch_info-modal-btn-download" disabled={Boolean(qrState.error)}
                onClick={() => downloadSvgElement(svgRef.current, `${(branchCode || 'branch').toLowerCase()}-student-wifi-qr.svg`, { success: tUi('wifi_qr_downloaded'), error: tUi('wifi_qr_download_error') })}
                className="min-h-11 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-surface hover:bg-surface-hover text-text-primary border border-border font-semibold text-xs motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download size={14} className="text-info" /><span>{tUi('download_svg')}</span>
              </button>
              <button type="button" data-testid="manager_settings_branch_info-modal-btn-copy-all" onClick={handleCopyShareText} className="min-h-11 col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-primary-subtle hover:opacity-90 text-primary-text border border-primary font-semibold text-xs motion-safe:transition-all cursor-pointer">
                <Copy size={14} /><span>{tUi('copy_text')}</span>
              </button>
            </div>
            <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5"><Smartphone size={12} className="text-info" /><span>{tUi('connect_instructions_title')}</span></span>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                {connectSteps.map((item) => (
                  <div key={item.step} className="p-2 rounded-lg bg-surface border border-border">
                    <span className={`w-5 h-5 rounded-full font-bold text-xs inline-flex items-center justify-center mb-1 ${item.badgeCls}`}>{item.step}</span>
                    <p className="text-xs text-text-secondary font-medium">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
            <ManagerSettingsBranchInfoWifiCredentialsCard
              ssid={ssid} setSsid={setSsid} password={password} setPassword={setPassword}
              security={security} setSecurity={setSecurity} frequency={initialFrequency}
              showPassword={showPassword} setShowPassword={setShowPassword}
              isEditing={isEditing} setIsEditing={setIsEditing} isSaving={isSaving} copiedKey={copiedKey}
              onCopy={(text, label, key) => void handleCopy(text, label, key)}
              onSaveEdit={(e) => void handleSaveEdit(e)} onResetEdit={handleResetEdit}
            />
            <div className="p-3 rounded-xl bg-warning-bg border border-warning text-xs text-warning-text flex items-start gap-2.5">
              <Info size={16} className="text-warning-text shrink-0 mt-0.5" />
              <p className="text-xs leading-relaxed">{tUi('operations_tip')}</p>
            </div>
          </div>
        </div>
        <div className="mgr-wifi-modal-footer flex items-center justify-between px-5 py-3 border-t text-xs">
          <span className="text-text-secondary text-xs flex items-center gap-1.5"><ShieldCheck size={13} className="text-success" /><span>{tUi('iso_protocol_hint')}</span></span>
          <button type="button" onClick={onClose} className="min-h-11 px-4 py-1.5 rounded-lg bg-surface hover:bg-surface-hover text-text-primary border border-border font-semibold text-xs cursor-pointer motion-safe:transition-colors">{tUi('close')}</button>
        </div>
      </div>
    </div>
  );
}

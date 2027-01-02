'use client';

import type { WifiQrSecurity } from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoWifiQr';
import { Check, CheckCircle2, Copy, Eye, EyeOff, Printer, QrCode, Radio, Wifi } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerSettingsBranchInfoWifiCardProps {
  wifiConfig: { ssid: string; password: string; security: WifiQrSecurity };
  hasWifiPassword?: boolean;
  wifiFrequency?: string;
  pageQrSvg: { viewBox: string; path: string } | null;
  qrUnavailableReason?: 'missing' | 'too_long' | null;
  showPagePassword: boolean;
  setShowPagePassword: (val: boolean) => void;
  copiedKey: string | null;
  onCopy: (text: string, label: string, key: string) => void;
  onOpenModal: () => void;
}

/** Highlighted card showing student Wi-Fi QR thumbnail, credentials, and standee modal actions. */
export function ManagerSettingsBranchInfoWifiCard({
  wifiConfig,
  hasWifiPassword = false,
  wifiFrequency,
  pageQrSvg,
  qrUnavailableReason = null,
  showPagePassword,
  setShowPagePassword,
  copiedKey,
  onCopy,
  onOpenModal,
}: ManagerSettingsBranchInfoWifiCardProps) {
  const tUi = useTranslations('manager.manager_branch_info.ui');
  const badgeLabel = wifiFrequency?.trim() || wifiConfig.security;

  return (
    <div
      data-testid="manager_settings_branch_info-wifi-card"
      className="mgr-branch-wifi-surface rounded-xl border p-4 space-y-3.5 shadow-md relative overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5 relative z-10">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-warning-bg text-warning-text flex items-center justify-center shrink-0 border border-warning">
            <Wifi size={14} />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider flex items-center gap-1.5">
              <span>{tUi('student_wifi_connect')}</span>
            </h3>
            <span className="text-xs text-text-secondary block">
              {tUi('wifi_qr_code')}
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-warning-bg text-warning-text border border-warning shrink-0">
          <Radio size={10} className="text-warning-text" />
          <span>{badgeLabel}</span>
        </span>
      </div>

      <div className="flex items-center gap-3.5 relative z-10">
        <button
          type="button"
          data-testid="manager_settings_branch_info-btn-qr-enlarge"
          onClick={onOpenModal}
          className="relative w-24 h-24 sm:w-28 sm:h-28 bg-card rounded-xl p-2 shrink-0 border-2 border-warning motion-safe:transition-all shadow-lg group cursor-pointer flex items-center justify-center"
          title={tUi('qr_enlarge_title')}
        >
          {pageQrSvg ? (
            <>
              <svg
                data-testid="manager_settings_branch_info-wifi-card-qr"
                viewBox={pageQrSvg.viewBox}
                className="w-full h-full group-hover:scale-105 motion-safe:transition-transform"
                shapeRendering="crispEdges"
              >
                <rect width="100%" height="100%" className="fill-white" />
                <path d={pageQrSvg.path} className="fill-black" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-5 h-5 rounded-md bg-card border border-border shadow-sm flex items-center justify-center text-text-primary">
                  <Wifi size={10} />
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-center gap-1 p-1 text-text-secondary">
              <QrCode size={18} className="text-warning" />
              <span className="text-xs leading-tight">
                {qrUnavailableReason === 'too_long' ? tUi('wifi_qr_too_long') : tUi('wifi_qr_unavailable')}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-overlay opacity-0 group-hover:opacity-100 rounded-xl motion-safe:transition-opacity flex flex-col items-center justify-center text-xs font-bold text-warning gap-1">
            <QrCode size={16} />
            <span>{tUi('enlarge')}</span>
          </div>
        </button>

        <div className="flex-1 min-w-0 space-y-2 text-xs">
          <div className="p-2 rounded-lg bg-warning-bg border border-warning">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs text-warning-text font-medium truncate">
                {tUi('wifi_ssid')}
              </span>
              <button
                type="button"
                data-testid="manager_settings_branch_info-btn-copy-ssid"
                disabled={!wifiConfig.ssid.trim()}
                onClick={() => onCopy(wifiConfig.ssid, tUi('wifi_ssid'), 'card_ssid')}
                className="min-h-11 min-w-11 -m-2 inline-flex items-center justify-center text-warning-text hover:opacity-80 cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                title={tUi('copy_ssid')}
                aria-label={tUi('copy_ssid')}
              >
                {copiedKey === 'card_ssid' ? <Check size={14} className="text-success" /> : <Copy size={14} />}
              </button>
            </div>
            <span className="font-mono font-bold text-text-primary text-xs truncate block mt-0.5">
              {wifiConfig.ssid || '—'}
            </span>
          </div>

          <div className="p-2 rounded-lg bg-card border border-border">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs text-text-secondary font-medium truncate">
                {tUi('wifi_password')}
              </span>
              <div className="flex items-center">
                <button
                  type="button"
                  data-testid="manager_settings_branch_info-btn-toggle-password"
                  disabled={!wifiConfig.password}
                  onClick={() => setShowPagePassword(!showPagePassword)}
                  className="min-h-11 min-w-11 -my-2 inline-flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                  title={showPagePassword ? tUi('hide_password') : tUi('show_password')}
                  aria-label={showPagePassword ? tUi('hide_password') : tUi('show_password')}
                >
                  {showPagePassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button
                  type="button"
                  data-testid="manager_settings_branch_info-btn-copy-password"
                  disabled={!wifiConfig.password}
                  onClick={() => onCopy(wifiConfig.password, tUi('wifi_password'), 'card_pwd')}
                  className="min-h-11 min-w-11 -my-2 -mr-2 inline-flex items-center justify-center text-text-secondary hover:text-warning cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                  title={tUi('copy_password')}
                  aria-label={tUi('copy_password')}
                >
                  {copiedKey === 'card_pwd' ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                </button>
              </div>
            </div>
            <span className="font-mono font-bold text-warning text-xs truncate block mt-0.5">
              {!wifiConfig.password
                ? (hasWifiPassword
                    ? '••••••••••••'
                    : (wifiConfig.security === 'nopass' ? tUi('wifi_open_network_label') : '—'))
                : showPagePassword
                  ? wifiConfig.password
                  : '••••••••••••'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1 border-t border-border relative z-10">
        <button
          type="button"
          data-testid="manager_settings_branch_info-btn-print-standee"
          onClick={onOpenModal}
          className="min-h-11 flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary hover:bg-primary-hover border border-primary text-on-primary font-bold text-xs motion-safe:transition-all shadow-md cursor-pointer"
        >
          <Printer size={14} />
          <span>{tUi('print_front_desk_standee')}</span>
        </button>
        <button
          type="button"
          data-testid="manager_settings_branch_info-btn-standee-preview"
          onClick={onOpenModal}
          className="min-h-11 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-surface hover:bg-surface-hover text-text-primary border border-border font-semibold text-xs motion-safe:transition-all cursor-pointer"
          title={tUi('standee_preview_title')}
        >
          <QrCode size={14} className="text-info" />
          <span>{tUi('standee_preview')}</span>
        </button>
      </div>

      <div className="p-2 rounded-lg bg-success-bg border border-success text-xs text-success-text flex items-center gap-1.5 relative z-10">
        <CheckCircle2 size={12} className="text-success-text shrink-0" />
        <span>{tUi('wifi_operations_hint')}</span>
      </div>
    </div>
  );
}

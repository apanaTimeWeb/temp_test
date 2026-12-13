'use client';

import { Check, CheckCircle2, Copy, Eye, EyeOff, Printer, QrCode, Radio, Wifi } from 'lucide-react';

interface ManagerSettingsBranchInfoWifiCardProps {
  wifiConfig: { ssid: string; password: string; security: 'WPA' | 'WEP' | 'nopass' };
  pageQrSvg: { viewBox: string; path: string };
  showPagePassword: boolean;
  setShowPagePassword: (val: boolean) => void;
  copiedKey: string | null;
  onCopy: (text: string, label: string, key: string) => void;
  onOpenModal: () => void;
  t: (key: string, fallback: string) => string;
}

/** Highlighted card showing student Wi-Fi QR thumbnail, credentials, and standee modal actions. */
export function ManagerSettingsBranchInfoWifiCard({
  wifiConfig,
  pageQrSvg,
  showPagePassword,
  setShowPagePassword,
  copiedKey,
  onCopy,
  onOpenModal,
  t,
}: ManagerSettingsBranchInfoWifiCardProps) {
  return (
    <div className="mgr-branch-wifi-surface rounded-xl border p-4 space-y-3.5 shadow-md relative overflow-hidden">
      <div className="absolute top-0 right-0 w-36 h-36 bg-warning/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex items-center justify-between border-b border-border-default pb-2.5 relative z-10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-warning-bg text-warning flex items-center justify-center shrink-0 border border-warning-border">
            <Wifi size={14} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider flex items-center gap-1.5">
              <span>{t('student_wifi_connect', 'Student Wi-Fi Connect')}</span>
            </h3>
            <span className="text-micro text-text-muted block">
              {t('wifi_qr_code', 'Front Desk QR Code Standee')}
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-micro font-bold bg-warning-bg text-warning border border-warning-border">
          <Radio size={10} className="motion-safe:animate-pulse text-warning" />
          <span>5G Active</span>
        </span>
      </div>

      <div className="flex items-center gap-3.5 relative z-10">
        <button
          type="button"
          onClick={onOpenModal}
          className="relative w-24 h-24 sm:w-28 sm:h-28 bg-white rounded-xl p-2 shrink-0 border-2 border-warning-border hover:border-warning motion-safe:transition-all shadow-lg group cursor-pointer flex items-center justify-center"
          title="Click to view full standee & print"
        >
          <svg
            viewBox={pageQrSvg.viewBox}
            className="w-full h-full text-text-primary group-hover:scale-105 motion-safe:transition-transform"
            shapeRendering="crispEdges"
          >
            <path d={pageQrSvg.path} className="fill-black" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-5 h-5 rounded-md bg-white border border-border-default shadow-xs flex items-center justify-center text-text-primary">
              <Wifi size={10} />
            </div>
          </div>
          <div className="absolute inset-0 bg-overlay opacity-0 group-hover:opacity-100 rounded-xl motion-safe:transition-opacity flex flex-col items-center justify-center text-micro font-bold text-warning gap-1">
            <QrCode size={16} />
            <span>Enlarge</span>
          </div>
        </button>

        <div className="flex-1 min-w-0 space-y-2 text-xs">
          <div className="p-2 rounded-lg bg-warning-bg border border-warning-border">
            <div className="flex items-center justify-between">
              <span className="text-micro text-warning font-medium">
                {t('wifi_ssid', 'Network Name (SSID)')}
              </span>
              <button
                type="button"
                onClick={() => onCopy(wifiConfig.ssid, 'Wi-Fi SSID', 'card_ssid')}
                className="text-warning hover:opacity-80 cursor-pointer p-0.5"
                title="Copy SSID"
              >
                {copiedKey === 'card_ssid' ? <Check size={11} className="text-success" /> : <Copy size={11} />}
              </button>
            </div>
            <span className="font-mono font-bold text-text-primary text-xs truncate block mt-0.5">
              {wifiConfig.ssid}
            </span>
          </div>

          <div className="p-2 rounded-lg bg-card border border-border-default">
            <div className="flex items-center justify-between">
              <span className="text-micro text-text-muted font-medium">
                {t('wifi_password', 'Password')}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowPagePassword(!showPagePassword)}
                  className="text-text-muted hover:text-text-primary cursor-pointer p-0.5"
                  title={showPagePassword ? 'Hide password' : 'Show password'}
                >
                  {showPagePassword ? <EyeOff size={11} /> : <Eye size={11} />}
                </button>
                <button
                  type="button"
                  onClick={() => onCopy(wifiConfig.password, 'Wi-Fi Password', 'card_pwd')}
                  className="text-text-muted hover:text-warning cursor-pointer p-0.5"
                  title="Copy Password"
                >
                  {copiedKey === 'card_pwd' ? <Check size={11} className="text-success" /> : <Copy size={11} />}
                </button>
              </div>
            </div>
            <span className="font-mono font-bold text-warning text-xs truncate block mt-0.5">
              {showPagePassword ? wifiConfig.password : '••••••••••••'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1 border-t border-border-default relative z-10">
        <button
          type="button"
          onClick={onOpenModal}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary hover:bg-primary-hover border border-primary text-on-primary font-bold text-xs motion-safe:transition-all shadow-md cursor-pointer"
        >
          <Printer size={13} />
          <span>{t('print_front_desk_standee', 'Print Desk Standee')}</span>
        </button>
        <button
          type="button"
          onClick={onOpenModal}
          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-surface hover:bg-surface-hover text-text-primary border border-border-default font-semibold text-xs motion-safe:transition-all cursor-pointer"
          title="Open full standee view & scan instructions"
        >
          <QrCode size={13} className="text-info" />
          <span>Standee Preview</span>
        </button>
      </div>

      <div className="p-2 rounded-lg bg-success-bg border border-success-border text-micro text-success flex items-center gap-1.5 relative z-10">
        <CheckCircle2 size={11} className="text-success shrink-0" />
        <span>{t('wifi_operations_hint', 'Eliminates repeated Wi-Fi queries to branch manager.')}</span>
      </div>
    </div>
  );
}

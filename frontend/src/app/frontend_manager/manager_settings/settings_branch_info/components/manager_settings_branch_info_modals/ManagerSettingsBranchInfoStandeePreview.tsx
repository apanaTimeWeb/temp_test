'use client';

import type { WifiQrSecurity } from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoWifiQr';
import { QrCode, Smartphone, Wifi } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';

interface ManagerSettingsBranchInfoStandeePreviewProps {
  svgRef: RefObject<SVGSVGElement>;
  branchName: string;
  branchCode: string;
  managerName?: string;
  ssid: string;
  password: string;
  security?: WifiQrSecurity;
  initialFrequency: string;
  viewBox: string;
  path: string;
  qrError?: string | null;
}

/** Printable front-desk Wi-Fi acrylic standee preview card with vector SVG QR code. */
export function ManagerSettingsBranchInfoStandeePreview({
  svgRef,
  branchName,
  branchCode,
  managerName,
  ssid,
  password,
  security = 'WPA',
  initialFrequency,
  viewBox,
  path,
  qrError = null,
}: ManagerSettingsBranchInfoStandeePreviewProps) {
  const tUi = useTranslations('manager.manager_branch_info.ui');

  return (
    <div className="lg:col-span-6 flex flex-col items-center">
      <span className="text-xs font-bold uppercase tracking-wider text-warning mb-2 flex items-center gap-1.5 self-start">
        <Wifi size={12} />
        <span>{tUi('standee_preview_heading')}</span>
      </span>

      <div
        id="wifi-standee-print-zone"
        className="w-full max-w-sm rounded-2xl bg-card text-text-primary p-5 sm:p-6 shadow-2xl border-4 border-border flex flex-col items-center text-center relative overflow-hidden"
      >
        <div className="w-full pb-3 border-b-2 border-border flex flex-col items-center">
          <div className="flex items-center gap-2">
            <Wifi size={18} className="text-warning" />
            <span className="text-xs font-black uppercase tracking-widest text-text-primary">
              {tUi('high_speed_wifi_heading')}
            </span>
          </div>
          <h3 className="text-base font-extrabold text-text-primary mt-1 tracking-tight">
            {branchName || '—'}
          </h3>
          <div className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-surface border border-border text-xs font-mono font-bold text-text-secondary">
            <span>{branchCode || '—'}</span>
            <span>•</span>
            <span>{security}</span>
          </div>
        </div>

        <div className="my-4 p-3 bg-card rounded-xl border-2 border-border shadow-md relative">
          {!qrError && viewBox && path ? (
            <>
              <svg
                ref={svgRef}
                viewBox={viewBox}
                className="w-48 h-48 sm:w-52 sm:h-52"
                shapeRendering="crispEdges"
              >
                <rect width="100%" height="100%" className="fill-white" />
                <path d={path} className="fill-black" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-10 h-10 rounded-lg bg-card border-2 border-border shadow-md flex items-center justify-center text-text-primary">
                  <Wifi size={18} />
                </div>
              </div>
            </>
          ) : (
            <div className="w-48 h-48 sm:w-52 sm:h-52 flex flex-col items-center justify-center gap-2 p-4 text-center text-text-secondary">
              <QrCode size={28} className="text-warning" />
              <p className="text-xs font-medium">{qrError || tUi('wifi_qr_unavailable')}</p>
            </div>
          )}
        </div>

        <div className="w-full py-1.5 px-3 rounded-lg bg-warning-bg border border-warning mb-3 flex items-center justify-center gap-1.5 text-xs font-bold text-warning-text">
          <Smartphone size={13} className="text-warning-text shrink-0" />
          <span>{tUi('scan_to_connect')}</span>
        </div>

        <div className="w-full rounded-xl bg-surface border border-border p-2.5 text-left space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-text-secondary">{tUi('wifi_ssid')}:</span>
            <span className="font-mono font-black text-text-primary text-xs truncate">{ssid || '—'}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-text-secondary">{tUi('wifi_password')}:</span>
            <span className="font-mono font-black text-text-primary text-xs truncate">
              {password
                ? password
                : security === 'nopass'
                  ? tUi('wifi_open_network_label')
                  : tUi('wifi_password_missing_label')}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-border text-xs text-text-secondary">
            <span>{tUi('frequency_label')}: {initialFrequency || '—'}</span>
            <span className="font-semibold text-text-primary">{security}</span>
          </div>
        </div>

        <div className="mt-3 pt-2 border-t border-dashed border-border w-full text-xs text-text-secondary flex items-center justify-between gap-2">
          <span>{tUi('authorized_facility')}</span>
          {managerName ? <span>{tUi('manager_prefix', { name: managerName })}</span> : null}
        </div>
      </div>
    </div>
  );
}

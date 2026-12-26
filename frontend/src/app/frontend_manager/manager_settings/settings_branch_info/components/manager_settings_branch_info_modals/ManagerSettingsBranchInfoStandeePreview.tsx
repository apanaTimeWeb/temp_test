'use client';

import { Smartphone, Wifi } from 'lucide-react';
import type { RefObject } from 'react';

interface ManagerSettingsBranchInfoStandeePreviewProps {
  svgRef: RefObject<SVGSVGElement>;
  branchName: string;
  branchCode: string;
  managerName?: string;
  ssid: string;
  password: string;
  security?: 'WPA' | 'WEP' | 'nopass';
  initialFrequency: string;
  viewBox: string;
  path: string;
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
}: ManagerSettingsBranchInfoStandeePreviewProps) {
  return (
    <div className="lg:col-span-6 flex flex-col items-center">
      <span className="text-xs font-bold uppercase tracking-wider text-warning mb-2 flex items-center gap-1.5 self-start">
        <Wifi size={12} />
        <span>Front Desk Acrylic Standee Preview</span>
      </span>

      <div
        id="wifi-standee-print-zone"
        className="w-full max-w-sm rounded-2xl bg-card text-text-primary p-5 sm:p-6 shadow-2xl border-4 border-border flex flex-col items-center text-center relative overflow-hidden"
      >
        <div className="w-full pb-3 border-b-2 border-border flex flex-col items-center">
          <div className="flex items-center gap-2">
            <Wifi size={18} className="text-warning" />
            <span className="text-xs font-black uppercase tracking-widest text-text-primary">
              High-Speed Student Wi-Fi
            </span>
          </div>
          <h3 className="text-base font-extrabold text-text-primary mt-1 tracking-tight">
            {branchName}
          </h3>
          <div className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-surface border border-border text-xs font-mono font-bold text-text-secondary">
            <span>{branchCode}</span>
            <span>•</span>
            <span>Study Zone Free Access</span>
          </div>
        </div>

        <div className="my-4 p-3 bg-card rounded-xl border-2 border-border shadow-md relative">
          <svg
            ref={svgRef}
            viewBox={viewBox}
            className="w-48 h-48 sm:w-52 sm:h-52 text-text-primary"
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
        </div>

        <div className="w-full py-1.5 px-3 rounded-lg bg-warning-bg border border-warning mb-3 flex items-center justify-center gap-1.5 text-xs font-bold text-warning">
          <Smartphone size={13} className="text-warning shrink-0" />
          <span>Scan with Phone Camera to Auto-Connect</span>
        </div>

        <div className="w-full rounded-xl bg-surface border border-border p-2.5 text-left space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-text-secondary">Wi-Fi Network (SSID):</span>
            <span className="font-mono font-black text-text-primary text-xs">{ssid}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-text-secondary">Password:</span>
            <span className="font-mono font-black text-text-primary text-xs">
              {password
                ? password
                : security === 'nopass'
                  ? '(No Password / Open)'
                  : ssid.trim()
                    ? '(Password Set — Hidden)'
                    : '(Not Configured)'}
            </span>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-border text-xs text-text-secondary">
            <span>Frequency: {initialFrequency}</span>
            <span className="font-semibold text-success">● 5G Online</span>
          </div>
        </div>

        <div className="mt-3 pt-2 border-t border-dashed border-border w-full text-xs text-text-secondary flex items-center justify-between">
          <span>Authorized Library Facility</span>
          {managerName && <span>Manager: {managerName}</span>}
        </div>
      </div>
    </div>
  );
}

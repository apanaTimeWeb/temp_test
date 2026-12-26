'use client';

import { encodeCode128B } from '@/app/frontend_manager/manager_members/members_id_card_generator/utils/ManagerMembersIdCardGeneratorCode128';
import {
  buildIdCardQrSvgPath,
  buildIdCardWifiQrPayload,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/utils/ManagerMembersIdCardGeneratorQrEngine';
import { useMemo } from 'react';

export function ManagerMembersIdCardGeneratorBarcodeStripes({
  id,
  prefix = 'code128',
}: {
  id: string;
  count?: number;
  palette?: [string, string, string];
  prefix?: string;
}) {
  const safeId = id && id.trim().length > 0 ? id.trim() : 'ID-0';
  const encoded = useMemo(() => encodeCode128B(safeId), [safeId]);

  return (
    <svg
      viewBox={`0 0 ${encoded.totalWidth} 36`}
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={`Barcode for ${safeId}`}
      className="w-full h-full block mgr-idcard-barcode-svg"
    >
      <rect width={encoded.totalWidth} height="36" className="mgr-idcard-qr-bg" />
      {encoded.bars.map((bar, index) => (
        <rect
          key={`${prefix}-${index}-${bar.x}`}
          x={bar.x}
          y="2"
          width={bar.width}
          height="32"
          className="mgr-idcard-qr-fg"
        />
      ))}
    </svg>
  );
}

export function ManagerMembersIdCardGeneratorQrSvg({
  code,
  ariaLabel,
}: {
  code: string;
  darkColor?: string;
  ariaLabel?: string;
}) {
  const safeCode = code && code.trim().length > 0 ? code.trim() : 'INVALID';
  const qr = useMemo(() => buildIdCardQrSvgPath(safeCode, 2), [safeCode]);

  return (
    <svg
      width="100%"
      height="100%"
      viewBox={qr.viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={ariaLabel ?? 'Verification QR code'}
      data-testid="id-card-qr-svg"
      className="w-full h-full block"
    >
      <rect width="100%" height="100%" className="mgr-idcard-qr-bg" />
      <path d={qr.path} className="mgr-idcard-qr-fg" shapeRendering="crispEdges" />
    </svg>
  );
}

export function ManagerMembersIdCardGeneratorWifiQrSvg({
  ssid,
  password,
}: {
  ssid?: string;
  password?: string;
}) {
  const payload = useMemo(() => buildIdCardWifiQrPayload(ssid, password), [ssid, password]);
  const qr = useMemo(() => (payload ? buildIdCardQrSvgPath(payload, 2) : null), [payload]);

  if (!qr) {
    return null;
  }

  return (
    <svg
      width="100%"
      height="100%"
      viewBox={qr.viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Wi-Fi Access QR code"
      data-testid="id-card-wifi-qr-svg"
      className="w-full h-full block"
    >
      <rect width="100%" height="100%" className="mgr-idcard-qr-bg" />
      <path d={qr.path} className="mgr-idcard-qr-fg" shapeRendering="crispEdges" />
    </svg>
  );
}

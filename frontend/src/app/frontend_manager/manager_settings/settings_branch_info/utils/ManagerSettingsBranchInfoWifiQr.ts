import { QRCodeModel } from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoQrCore';
import {
  getRSBlocks,
  QRErrorCorrectLevel,
  type QRErrorCorrection,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoQrTables';

export { QRErrorCorrectLevel, type QRErrorCorrection };

export type WifiQrSecurity = 'WPA' | 'WPA2' | 'WPA3' | 'WEP' | 'nopass';

export interface WifiQrConfig {
  ssid: string;
  password?: string;
  security?: WifiQrSecurity;
  hidden?: boolean;
}

/** Escapes special characters for Wi-Fi QR Code payloads. */
export function escapeWifiString(str: string): string {
  if (!str) return '';
  return str.replace(/([\\;,:"'])/g, '\\$1');
}

/** Returns true only when the SSID is present and protected networks include a password. */
export function canGenerateWifiQr(config: WifiQrConfig): boolean {
  if (!config.ssid.trim()) return false;
  const security = config.security ?? (config.password ? 'WPA' : 'nopass');
  if (security !== 'nopass' && !config.password?.trim()) return false;
  return true;
}

/** Formats a standard Wi-Fi QR payload; never downgrades a protected network with missing password to nopass. */
export function formatWifiQrPayload(config: WifiQrConfig): string {
  const ssid = escapeWifiString(config.ssid.trim());
  if (!ssid) return '';
  const security = config.security || (config.password ? 'WPA' : 'nopass');
  const hiddenPart = config.hidden ? ';H:true' : '';
  if (security === 'nopass') {
    return `WIFI:S:${ssid};T:nopass${hiddenPart};;`;
  }
  if (!config.password?.trim()) {
    return '';
  }
  const qrType = security === 'WEP' ? 'WEP' : 'WPA';
  return `WIFI:S:${ssid};T:${qrType};P:${escapeWifiString(config.password)}${hiddenPart};;`;
}

/** Generates a 2D boolean matrix representing the QR code; throws RangeError if payload exceeds version 10. */
export function generateQrMatrix(text: string, ecLevel: QRErrorCorrection = 'M'): boolean[][] {
  const payload = text.trim();
  if (!payload) {
    throw new RangeError('Wi-Fi QR payload cannot be empty.');
  }
  const ec = QRErrorCorrectLevel[ecLevel];
  const bytesCount = new TextEncoder().encode(payload).length;
  let typeNumber: number | null = null;
  for (let t = 1; t <= 10; t++) {
    const cap = getRSBlocks(t, ec).reduce((acc, b) => acc + b.dataCount, 0);
    if (bytesCount + 2 <= cap) {
      typeNumber = t;
      break;
    }
  }
  if (typeNumber === null) {
    throw new RangeError('Wi-Fi QR payload exceeds maximum QR version 10 capacity.');
  }
  const qr = new QRCodeModel(typeNumber, ec);
  qr.make(payload);
  return Array.from({ length: qr.moduleCount }, (_, r) =>
    Array.from({ length: qr.moduleCount }, (__, c) => qr.isDark(r, c)),
  );
}

/** Converts a QR boolean matrix into a scalable SVG path string. */
export function generateQrSvgPath(matrix: boolean[][], margin = 2): { viewBox: string; path: string; totalSize: number } {
  const size = matrix.length;
  const totalSize = size + margin * 2;
  let path = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        path += `M${c + margin},${r + margin}h1v1h-1z `;
      }
    }
  }
  return { viewBox: `0 0 ${totalSize} ${totalSize}`, path: path.trim(), totalSize };
}

import {
  canGenerateWifiQr,
  escapeWifiString,
  formatWifiQrPayload,
  generateQrMatrix,
  generateQrSvgPath,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoWifiQr';
import { describe, expect, it } from 'vitest';

describe('ManagerSettingsBranchInfoWifiQr', () => {
  describe('escapeWifiString', () => {
    it('escapes reserved wifi characters', () => {
      expect(escapeWifiString('My:Net;Work"\\')).toBe('My\\:Net\\;Work\\"\\\\');
    });

    it('returns empty string on empty input', () => {
      expect(escapeWifiString('')).toBe('');
    });
  });

  describe('formatWifiQrPayload & canGenerateWifiQr', () => {
    it('formats WPA/WPA2/WPA3 protected network correctly', () => {
      const payload = formatWifiQrPayload({
        ssid: 'Branch_Student_5G',
        password: 'StudyPass@2026',
        security: 'WPA2',
      });
      expect(payload).toBe('WIFI:S:Branch_Student_5G;T:WPA;P:StudyPass@2026;;');
      expect(canGenerateWifiQr({ ssid: 'Branch_Student_5G', password: 'StudyPass@2026', security: 'WPA2' })).toBe(true);
    });

    it('never downgrades a protected network with missing password to nopass', () => {
      expect(canGenerateWifiQr({ ssid: 'ProtectedNet', password: '', security: 'WPA' })).toBe(false);
      expect(formatWifiQrPayload({ ssid: 'ProtectedNet', password: '', security: 'WPA' })).toBe('');
      expect(formatWifiQrPayload({ ssid: 'ProtectedNet', password: '   ', security: 'WPA3' })).toBe('');
    });

    it('formats open / nopass network without password field', () => {
      const payload = formatWifiQrPayload({
        ssid: 'Library_Free_Open',
        security: 'nopass',
      });
      expect(payload).toBe('WIFI:S:Library_Free_Open;T:nopass;;');
      expect(canGenerateWifiQr({ ssid: 'Library_Free_Open', security: 'nopass' })).toBe(true);
    });

    it('supports hidden SSID option and escapes special characters', () => {
      const payload = formatWifiQrPayload({
        ssid: 'Library;Zone:1',
        password: 'pass;word:123',
        security: 'WPA',
        hidden: true,
      });
      expect(payload).toBe('WIFI:S:Library\\;Zone\\:1;T:WPA;P:pass\\;word\\:123;H:true;;');
    });
  });

  describe('generateQrMatrix', () => {
    it('generates a valid square matrix with finder pattern for wifi string', () => {
      const payload = formatWifiQrPayload({
        ssid: 'Branch_Student_5G',
        password: 'StudyPass@2026',
      });
      const matrix = generateQrMatrix(payload, 'M');

      expect(Array.isArray(matrix)).toBe(true);
      expect(matrix.length).toBeGreaterThanOrEqual(21);
      expect(matrix[0].length).toBe(matrix.length);
      for (let c = 0; c < 7; c++) {
        expect(matrix[0][c]).toBe(true);
        expect(matrix[6][c]).toBe(true);
      }
      for (let r = 0; r < 7; r++) {
        expect(matrix[r][0]).toBe(true);
        expect(matrix[r][6]).toBe(true);
      }
      expect(matrix[1][1]).toBe(false);
    });

    it('throws RangeError when payload exceeds QR version 10 capacity', () => {
      expect(() => generateQrMatrix('A'.repeat(400), 'M')).toThrow(RangeError);
    });
  });

  describe('generateQrSvgPath', () => {
    it('produces valid SVG path data and viewBox', () => {
      const matrix = generateQrMatrix('WIFI:S:TestNet;T:WPA;P:12345678;;');
      const svg = generateQrSvgPath(matrix, 2);

      expect(svg.viewBox).toBe(`0 0 ${matrix.length + 4} ${matrix.length + 4}`);
      expect(svg.totalSize).toBe(matrix.length + 4);
      expect(svg.path).toContain('M');
      expect(svg.path).toContain('h1v1h-1z');
    });
  });
});

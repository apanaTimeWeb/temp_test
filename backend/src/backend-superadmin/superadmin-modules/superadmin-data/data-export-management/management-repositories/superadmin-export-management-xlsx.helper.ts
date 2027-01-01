// RESPONSIBILITY: Builds styled ExcelJS .xlsx workbooks for library/branch exit handover with formula-injection protection.
// FLOW: bundle.helper.ts -> xlsx.helper.ts -> Buffer (.xlsx bytes)

import ExcelJS from 'exceljs';

import type { ExitSheetData } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-exit-queries.helper.js';

const EXCEL_SHEET_NAME_MAX = 31;
const SAFE_SHEET_RE = /[:\\/?*[\]]/g;

function sanitizeSheetName(raw: string, used: Set<string>): string {
  const base = raw.replace(SAFE_SHEET_RE, '_').trim().slice(0, EXCEL_SHEET_NAME_MAX) || 'Sheet';
  let name = base;
  let n = 2;
  while (used.has(name.toLowerCase())) {
    const suffix = `_${n++}`;
    name = `${base.slice(0, EXCEL_SHEET_NAME_MAX - suffix.length)}${suffix}`;
  }
  used.add(name.toLowerCase());
  return name;
}

/** Guards spreadsheet cells against formula injection (=, +, -, @, tab, CR) while preserving numbers cleanly. */
function safeCellValue(value: unknown): string | number | boolean {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : '';
  const text = value instanceof Date ? value.toISOString() : typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

function styleHeaderRow(row: ExcelJS.Row): void {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  row.alignment = { vertical: 'middle', horizontal: 'left' };
  row.height = 22;
}

function applyColumnWidths(ws: ExcelJS.Worksheet, keys: readonly string[], rows: ReadonlyArray<Record<string, unknown>>): void {
  keys.forEach((key, idx) => {
    let maxLen = key.length + 2;
    const sampleCount = Math.min(rows.length, 60);
    for (let i = 0; i < sampleCount; i++) {
      const len = String(rows[i]?.[key] ?? '').length;
      if (len > maxLen) maxLen = len;
    }
    ws.getColumn(idx + 1).width = Math.min(44, Math.max(12, maxLen + 2));
  });
}

export async function buildExitWorkbookBufferAsync(input: {
  readonly title: string;
  readonly libraryName: string;
  readonly scopeLabel: string;
  readonly generatedAtIso: string;
  readonly kpis: Record<string, string | number>;
  readonly sheets: readonly ExitSheetData[];
}): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Smart Library 360 SuperAdmin Export';
  wb.created = new Date(input.generatedAtIso);
  const usedNames = new Set<string>();

  // 1. 01_Summary tab
  const summaryWs = wb.addWorksheet(sanitizeSheetName('01_Summary', usedNames), { views: [{ state: 'frozen', ySplit: 1 }] });
  summaryWs.addRow(['Metric / Section', 'Value']);
  styleHeaderRow(summaryWs.getRow(1));
  summaryWs.addRow(['Report Title', safeCellValue(input.title)]);
  summaryWs.addRow(['Library Name', safeCellValue(input.libraryName)]);
  summaryWs.addRow(['Export Scope', safeCellValue(input.scopeLabel)]);
  summaryWs.addRow(['Generated At (UTC)', safeCellValue(input.generatedAtIso)]);
  summaryWs.addRow(['Security Note', 'Password hashes, MFA secrets, sessions, and other tenants are excluded.']);
  summaryWs.addRow(['', '']);
  const kpiHeader = summaryWs.addRow(['Key Metric', 'Value']);
  styleHeaderRow(kpiHeader);
  for (const [k, v] of Object.entries(input.kpis)) {
    summaryWs.addRow([safeCellValue(k.replaceAll('_', ' ')), safeCellValue(v)]);
  }
  summaryWs.addRow(['', '']);
  const sheetHeader = summaryWs.addRow(['Sheet Tab', 'Row Count']);
  styleHeaderRow(sheetHeader);
  for (const s of input.sheets) {
    summaryWs.addRow([safeCellValue(s.name), s.rows.length]);
  }
  summaryWs.getColumn(1).width = 34;
  summaryWs.getColumn(2).width = 48;

  // 2. Data tabs
  for (const sheet of input.sheets) {
    const ws = wb.addWorksheet(sanitizeSheetName(sheet.name, usedNames), { views: [{ state: 'frozen', ySplit: 1 }] });
    if (sheet.rows.length === 0) {
      const hdr = ws.addRow(['Status']);
      styleHeaderRow(hdr);
      ws.addRow(['No records found for this scope.']);
      ws.getColumn(1).width = 36;
      continue;
    }
    const keys = Object.keys(sheet.rows[0]!);
    const hdr = ws.addRow(keys.map((k) => k.replaceAll('_', ' ')));
    styleHeaderRow(hdr);
    for (const row of sheet.rows) {
      ws.addRow(keys.map((k) => safeCellValue(row[k])));
    }
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: keys.length } };
    applyColumnWidths(ws, keys, sheet.rows);
  }

  const arrBuf = await wb.xlsx.writeBuffer();
  return Buffer.from(arrBuf);
}

'use client';

import {
  NON_LATIN_PDF_FALLBACK_NOTICE,
  assemblePdfBlob,
  buildBannerCmd,
  buildPdfInfo,
  pdfTextCmd,
  sanitizePdfText,
  wrapPdfText,
} from '@/app/frontend_admin/admin_finance/finance_payments/utils/adminFinancePaymentsPdfLayout';

export { NON_LATIN_PDF_FALLBACK_NOTICE, sanitizePdfText, wrapPdfText };
export interface AdminFinancePaymentsPdfMeta { label: string; value: string }
export interface AdminFinancePaymentsPdfLineItem { desc: string; amount: string }
export interface AdminFinancePaymentsPdfSpec {
  title: string;
  subtitle: string;
  meta: AdminFinancePaymentsPdfMeta[];
  items: AdminFinancePaymentsPdfLineItem[];
  totals: { label: string; value: string };
  footer: string;
  themeColor?: [number, number, number];
}
export interface AdminFinancePaymentsPdfResult { blob: Blob; pageCount: number; hasNonLatinFallback: boolean }

export function buildSimplePdfDocument(spec: AdminFinancePaymentsPdfSpec): AdminFinancePaymentsPdfResult {
  const [r, g, b] = spec.themeColor ?? [0.02, 0.47, 0.34];
  let hasNonLatinFallback = false;
  const clean = (raw: unknown): string => {
    const res = sanitizePdfText(raw);
    if (res.hasNonLatinFallback) hasNonLatinFallback = true;
    return res.text;
  };
  const titleLines = wrapPdfText(clean(spec.title), 52);
  const subLines = wrapPdfText(clean(spec.subtitle), 88);
  const bannerH = Math.max(55, 22 + titleLines.length * 18 + subLines.length * 12);
  const pages: string[] = [];
  let stream = '';
  let y = 815;
  const drawTableHeader = (): void => {
    stream += `0.94 0.96 0.98 rg\n50 ${y - 4} 495 20 re f\n0.1 0.1 0.1 rg\n`;
    stream += pdfTextCmd('F1', 9, 60, y, 'DESCRIPTION / PARTICULARS') + pdfTextCmd('F1', 9, 455, y, 'AMOUNT');
    y -= 18;
  };
  const startPage = (first: boolean, withHeader = false): void => {
    if (stream) pages.push(stream);
    stream = '';
    stream += buildBannerCmd([r, g, b], titleLines, subLines, bannerH, first);
    if (first) {
      y = 815 - bannerH - 22;
    } else {
      y = 762;
      if (withHeader) drawTableHeader();
    }
  };
  const ensure = (need: number, withHeader = false): void => { if (y - need < 98) startPage(false, withHeader); };
  startPage(true);
  for (const m of spec.meta) {
    const lLines = wrapPdfText(`${clean(m.label)}:`, 22);
    const vLines = wrapPdfText(clean(m.value), 68);
    for (let i = 0; i < Math.max(lLines.length, vLines.length); i += 1) {
      ensure(14);
      if (lLines[i]) stream += pdfTextCmd('F1', 9, 50, y, lLines[i]);
      if (vLines[i]) stream += pdfTextCmd('F2', 9, 170, y, vLines[i]);
      y -= 13;
    }
    y -= 2;
  }
  y -= 6;
  ensure(46);
  stream += `0.82 0.85 0.88 RG\n50 ${y} m 545 ${y} l S\n`;
  y -= 18;
  drawTableHeader();
  for (const item of spec.items) {
    const dLines = wrapPdfText(clean(item.desc), 66);
    const aLines = wrapPdfText(clean(item.amount), 18);
    for (let i = 0; i < Math.max(dLines.length, aLines.length); i += 1) {
      ensure(14, true);
      if (dLines[i]) stream += pdfTextCmd('F2', 9, 60, y, dLines[i]);
      if (aLines[i]) stream += pdfTextCmd('F1', 9, 455, y, aLines[i]);
      y -= 13;
    }
    y -= 3;
  }
  const totalLines = wrapPdfText(`${clean(spec.totals.label)}: ${clean(spec.totals.value)}`, 34);
  const boxH = Math.max(32, totalLines.length * 14 + 14);
  ensure(boxH + 46);
  y -= 10;
  stream += `0.93 0.98 0.95 rg\n315 ${y - boxH + 16} 230 ${boxH} re f\n${r} ${g} ${b} RG\n315 ${y - boxH + 16} 230 ${boxH} re S\n${r} ${g} ${b} rg\n`;
  for (let i = 0; i < totalLines.length; i += 1) stream += pdfTextCmd('F1', 10, 326, y - i * 14, totalLines[i]);
  stream += '0.3 0.3 0.3 RG\n380 90 m 545 90 l S\n0.2 0.2 0.2 rg\n' + pdfTextCmd('F2', 8, 400, 76, 'Authorized Accounts Officer');
  const footerLines = wrapPdfText(clean(spec.footer), 92);
  let fy = 66;
  stream += '0.45 0.45 0.45 rg\n';
  for (const ln of footerLines) { stream += pdfTextCmd('F2', 8, 50, fy, ln); fy -= 9; if (fy < 42) break; }
  if (hasNonLatinFallback) stream += pdfTextCmd('F2', 7, 50, 33, 'Note: Non-Latin text uses ASCII fallback; use HTML Print for native Devanagari.');
  pages.push(stream);
  const numbered = pages.map((p, i) => `${p}0.45 0.45 0.45 rg\n${pdfTextCmd('F2', 7, 495, 22, `Page ${i + 1} of ${pages.length}`)}`);
  const info = buildPdfInfo(titleLines.join(' '), subLines.join(' '), hasNonLatinFallback);
  return { blob: assemblePdfBlob(numbered, info), pageCount: pages.length, hasNonLatinFallback };
}

export const buildSimplePdfBlob = (spec: AdminFinancePaymentsPdfSpec): Blob => buildSimplePdfDocument(spec).blob;
export function downloadPdfBlob(blob: Blob, fileName: string): void {
  if (typeof window === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), { href: url, download: fileName, hidden: true });
  document.body.append(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function formatCleanPhoneNumber(rawPhone?: string): string {
  const digits = (rawPhone ?? '').replace(/\D/g, '');
  return !digits ? '' : (digits.length === 10 ? `91${digits}` : digits);
}
export function buildWhatsAppLink(phone: string | undefined, message: string): string {
  const cleanPhone = formatCleanPhoneNumber(phone);
  return cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}` : `https://wa.me/?text=${encodeURIComponent(message)}`;
}

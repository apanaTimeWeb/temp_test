'use client';

import type { FinancialReportExportSpec } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsExportTypes';
import { buildFinancialReportPdfPages } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsPdfStream';

export function buildFinancialReportPdfBlob(spec: FinancialReportExportSpec): Blob {
  const encoder = new TextEncoder();
  const byteLen = (s: string) => encoder.encode(s).length;
  const pageStreams = buildFinancialReportPdfPages(spec);
  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';

  // Object allocation: 1=Catalog, 2=Pages, 3=FontBold, 4=FontRegular, then pairs (Page, Content) starting at 5.
  const pageObjNums = pageStreams.map((_, i) => 5 + i * 2);
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`,
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];
  for (let i = 0; i < pageStreams.length; i += 1) {
    const pageId = 5 + i * 2;
    const contentId = pageId + 1;
    const stream = pageStreams[i] ?? '';
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${byteLen(stream)} >>\nstream\n${stream}\nendstream\nendobj\n`,
    );
  }

  const offsets: number[] = [];
  let currentOffset = byteLen(header);
  for (const obj of objects) {
    offsets.push(currentOffset);
    currentOffset += byteLen(obj);
  }

  const size = objects.length + 1;
  let xref = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${currentOffset}\n%%EOF\n`;

  return new Blob([encoder.encode(header + objects.join('') + xref + trailer)], { type: 'application/pdf' });
}

function toLocalCalendarIsoDate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function downloadFinancialReportPdf(spec: FinancialReportExportSpec): void {
  if (typeof window === 'undefined') return;
  const blob = buildFinancialReportPdfBlob(spec);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `admin-financial-statement-${spec.period}-${toLocalCalendarIsoDate()}.pdf`;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

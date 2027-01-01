'use client';

import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';

/**
 * Opens a print-formatted window to print the libraries roster.
 */
const escapeHtml = (v: unknown) => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

const formatMoney = (amount: number, currency = 'INR') => {
  const code = (currency || 'INR').trim().toUpperCase();
  try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: code, maximumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount); } catch { return `${code} ${amount.toLocaleString('en-IN')}`; }
};

export function printSuperadminLibrariesRoster(
  libraries: SuperadminLibrariesLibrary[],
  title = 'Registered Facilities Directory'
): void {
  const printWindow = window.open('', '_blank', 'width=1100,height=800');
  if (!printWindow) return;
  printWindow.opener = null;

  const revByCurrency = new Map<string, number>();
  for (const l of libraries) revByCurrency.set((l.currency || 'INR').trim().toUpperCase(), (revByCurrency.get((l.currency || 'INR').trim().toUpperCase()) ?? 0) + (l.revenue || 0));
  const totalRevText = revByCurrency.size === 0 ? formatMoney(0, 'INR') : Array.from(revByCurrency.entries()).map(([cur, amt]) => formatMoney(amt, cur)).join(' + ');
  const totalStudents = libraries.reduce((sum, l) => sum + (l.students || 0), 0);
  const totalBranches = libraries.reduce((sum, l) => sum + (l.branches || 0), 0);

  const rowsHtml = libraries
    .map(
      (lib, idx) => `
    <tr style="background: ${idx % 2 === 0 ? 'white' : 'rgb(248, 250, 252)'}; page-break-inside: avoid;">
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); font-weight: 700; font-size: 10px;">${escapeHtml(lib.name)}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); color: rgb(71, 85, 105); font-size: 9.5px;">${escapeHtml(lib.location)}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); text-align: center; font-size: 10px;">${lib.branches}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); text-align: right; font-size: 10px; font-weight: 600;">${lib.students?.toLocaleString() ?? 0}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); text-align: center; font-size: 9px;"><span style="display:inline-block; padding: 1px 6px; border-radius: 9999px; font-weight: 700; background: rgb(224, 231, 255); color: rgb(55, 48, 163);">${escapeHtml(lib.plan)}</span></td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); text-align: center; font-size: 9px;"><span style="display:inline-block; padding: 1px 6px; border-radius: 9999px; font-weight: 700; background: ${lib.status === 'Active' ? 'rgb(220, 252, 231); color: rgb(21, 128, 61);' : 'rgb(254, 243, 199); color: rgb(180, 83, 9);'}">${escapeHtml(lib.status)}</span></td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); text-align: right; font-weight: 700; font-size: 10px; color: rgb(5, 150, 105);">${escapeHtml(formatMoney(lib.revenue ?? 0, lib.currency))}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); font-size: 9.5px;">${escapeHtml(lib.owner)}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); font-size: 9px; color: rgb(71, 85, 105); word-break: break-all;">${escapeHtml(lib.email)}<br/><span style="color:rgb(2, 132, 199);font-weight:600;">${escapeHtml(lib.phone || '')}</span></td>
    </tr>`
    )
    .join('');

  const html = `
  <!DOCTYPE html>
  <html>
    <head>
      <title>${escapeHtml(title)} - Smart Library SaaS</title>
      <meta charset="utf-8" />
      <style>
        @page { size: landscape; margin: 8mm 6mm; }
        *, *::before, *::after { box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: rgb(15, 23, 42); margin: 0; padding: 10px; font-size: 10px; line-height: 1.3; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid rgb(79, 70, 229); padding-bottom: 8px; margin-bottom: 10px; }
        .title { font-size: 18px; font-weight: 800; color: rgb(30, 27, 75); margin: 0; text-transform: uppercase; letter-spacing: 0.5px; }
        .subtitle { font-size: 10px; color: rgb(100, 116, 139); margin-top: 2px; }
        .kpis { display: flex; gap: 10px; margin-bottom: 10px; }
        .kpi { flex: 1; padding: 6px 10px; background: rgb(248, 250, 252); border: 1px solid rgb(226, 232, 240); border-radius: 6px; display: flex; justify-content: space-between; align-items: center; }
        .kpi-label { font-size: 9px; color: rgb(100, 116, 139); text-transform: uppercase; font-weight: 700; }
        .kpi-val { font-size: 14px; font-weight: 800; color: rgb(15, 23, 42); }
        table { width: 100%; border-collapse: collapse; font-size: 10px; table-layout: fixed; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th { background: rgb(30, 27, 75); color: white; text-align: left; padding: 6px; font-size: 9px; text-transform: uppercase; letter-spacing: 0.05em; border: 1px solid rgb(49, 46, 129); }
        @media print {
          body { padding: 0; }
          .no-print { display: none !important; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1 class="title">${escapeHtml(title)}</h1>
          <p class="subtitle">Smart Library SaaS SuperAdmin Console • Generated: ${new Date().toLocaleString('en-IN')}</p>
        </div>
        <div class="no-print" style="display:flex;gap:8px;">
          <button onclick="window.print()" style="background:rgb(79, 70, 229);color:white;border:none;padding:6px 14px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">Print Roster</button>
          <button onclick="window.close()" style="background:rgb(241, 245, 249);color:rgb(71, 85, 105);border:1px solid rgb(203, 213, 225);padding:6px 12px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;">Close</button>
        </div>
      </div>
      <div class="kpis">
        <div class="kpi"><span class="kpi-label">Facilities:</span><span class="kpi-val">${libraries.length}</span></div>
        <div class="kpi"><span class="kpi-label">Branches:</span><span class="kpi-val">${totalBranches}</span></div>
        <div class="kpi"><span class="kpi-label">Students:</span><span class="kpi-val">${totalStudents.toLocaleString()}</span></div>
        <div class="kpi"><span class="kpi-label">Monthly MRR:</span><span class="kpi-val" style="color:rgb(5, 150, 105);">${escapeHtml(totalRevText)}</span></div>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col" style="width: 17%;">Library Name</th>
            <th scope="col" style="width: 13%;">Location</th>
            <th scope="col" style="width: 7%; text-align: center;">Branches</th>
            <th scope="col" style="width: 8%; text-align: right;">Students</th>
            <th scope="col" style="width: 8%; text-align: center;">Plan</th>
            <th scope="col" style="width: 8%; text-align: center;">Status</th>
            <th scope="col" style="width: 11%; text-align: right;">Monthly MRR</th>
            <th scope="col" style="width: 12%;">Owner</th>
            <th scope="col" style="width: 16%;">Contact Details</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </body>
  </html>`;

  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 500);
}

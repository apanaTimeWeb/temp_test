'use client';

import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';

/**
 * Exports libraries to an Excel-compatible (.xls) HTML document with styling.
 */
const escapeHtml = (v: unknown) => {
  const raw = String(v ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return safe
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
};

export function downloadSuperadminLibrariesExcel(
  libraries: SuperadminLibrariesLibrary[],
  filename = 'superadmin_libraries_directory.xls'
): void {
  const tableRows = libraries
    .map(
      (lib, idx) => `
    <tr style="background-color: ${idx % 2 === 0 ? 'white' : 'rgb(248, 250, 252)'};">
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); font-weight: bold;">${escapeHtml(lib.name)}</td>
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225);">${escapeHtml(lib.location)}</td>
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); text-align: center;">${lib.branches}</td>
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); text-align: right;">${lib.students?.toLocaleString() ?? 0}</td>
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); text-align: center;">${escapeHtml(lib.plan)}</td>
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); text-align: center; color: ${lib.status === 'Active' ? 'rgb(5, 150, 105)' : 'rgb(217, 119, 6)'}; font-weight: bold;">${escapeHtml(lib.status)}</td>
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); text-align: right; font-weight: bold;">₹${lib.revenue?.toLocaleString('en-IN') ?? 0}</td>
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225);">${escapeHtml(lib.owner)}</td>
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225);">${escapeHtml(lib.email)}</td>
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225);">${escapeHtml(lib.phone || 'N/A')}</td>
      <td style="padding: 8px; border: 1px solid rgb(203, 213, 225);">${escapeHtml(lib.nextRenewal)}</td>
    </tr>`
    )
    .join('');

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
  <head>
    <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Registered Libraries</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
    <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
    <style>
      body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
      table { border-collapse: collapse; width: 100%; }
      th { background-color: rgb(79, 70, 229); color: white; padding: 10px; font-weight: bold; border: 1px solid rgb(67, 56, 202); text-align: left; }
    </style>
  </head>
  <body>
    <h2>Smart Library SaaS - Registered Facilities Directory</h2>
    <p>Export Date: ${new Date().toLocaleString('en-IN')} | Total Facilities: ${libraries.length}</p>
    <table>
      <thead>
        <tr>
          <th scope="col">Library Name</th>
          <th scope="col">Location</th>
          <th scope="col">Branches</th>
          <th scope="col">Active Students</th>
          <th scope="col">Plan</th>
          <th scope="col">Status</th>
          <th scope="col">Monthly MRR</th>
          <th scope="col">Owner Name</th>
          <th scope="col">Contact Email</th>
          <th scope="col">Contact Phone</th>
          <th scope="col">Next Renewal</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>
  </body>
  </html>`;

  const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

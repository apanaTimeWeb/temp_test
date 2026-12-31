import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { formatBranchStatusLabel, formatCurrencyInr } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_utils';

/** Prints branch operations roster in 1 landscape page without overflow. */
const escapeHtml = (v: unknown) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export function printSuperadminBranchesRoster(
  branches: readonly SuperadminBranchRecord[],
  title = 'SuperAdmin Branch Operations & Capacity Roster',
  locale = 'en-IN',
): void {
  if (typeof window === 'undefined') return;
  const printWindow = window.open('', '_blank', 'width=1000,height=700');
  if (!printWindow) {
    window.print();
    return;
  }
  printWindow.opener = null;
  const dateStr = new Date().toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const totalCapacity = branches.reduce((acc, b) => acc + (b.capacity || 0), 0);
  const activeCount = branches.filter((b) => b.status === 'active').length;
  const formatBranchMoney = (amount: number, currency = 'INR') => {
    const code = (currency || 'INR').trim().toUpperCase();
    if (code === 'INR') return formatCurrencyInr(amount);
    try { return new Intl.NumberFormat(locale, { style: 'currency', currency: code, maximumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount); } catch { return `${code} ${amount.toLocaleString(locale)}`; }
  };
  const duesByCurrency = new Map<string, number>();
  for (const b of branches) duesByCurrency.set((b.currency || 'INR').trim().toUpperCase(), (duesByCurrency.get((b.currency || 'INR').trim().toUpperCase()) ?? 0) + (b.memberDues || 0));
  const totalDuesText = duesByCurrency.size === 0 ? formatCurrencyInr(0) : Array.from(duesByCurrency.entries()).map(([cur, amt]) => formatBranchMoney(amt, cur)).join(' + ');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${escapeHtml(title)}</title>
        <style>
          @page { size: landscape; margin: 8mm 6mm; }
          * { box-sizing: border-box; }
          body { font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: rgb(15, 23, 42); margin: 0; padding: 10px; font-size: 8.5pt; line-height: 1.25; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid rgb(3, 105, 161); padding-bottom: 8px; margin-bottom: 8px; }
          .title { font-size: 15px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: rgb(3, 105, 161); }
          .subtitle { font-size: 9.5px; color: rgb(100, 116, 139); margin-top: 2px; }
          .meta { font-size: 8.5px; text-align: right; color: rgb(71, 85, 105); }
          .kpi-strip { display: flex; gap: 8px; margin-bottom: 8px; }
          .kpi-chip { flex: 1; padding: 4px 8px; background: rgb(240, 249, 255); border: 1px solid rgb(186, 230, 253); border-radius: 4px; font-size: 8.5px; }
          .kpi-chip strong { font-size: 10.5px; color: rgb(3, 105, 161); display: block; }
          table { width: 100%; border-collapse: collapse; font-size: 8pt; table-layout: fixed; }
          th { background-color: rgb(241, 245, 249); color: rgb(15, 23, 42); text-align: left; padding: 4px 5px; border: 1px solid rgb(203, 213, 225); font-weight: 700; text-transform: uppercase; font-size: 7.5pt; }
          td { padding: 4px 5px; border: 1px solid rgb(226, 232, 240); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
          tr { page-break-inside: avoid; }
          tr:nth-child(even) { background-color: rgb(248, 250, 252); }
          .badge { display: inline-block; padding: 1px 4px; border-radius: 3px; font-size: 7.5px; font-weight: 700; text-transform: uppercase; }
          .badge-active { background: rgb(220, 252, 231); color: rgb(21, 128, 61); }
          .badge-suspended { background: rgb(254, 243, 199); color: rgb(180, 83, 9); }
          .badge-closed { background: rgb(241, 245, 249); color: rgb(100, 116, 139); }
          .footer { margin-top: 10px; font-size: 8px; color: rgb(148, 163, 184); display: flex; justify-content: space-between; border-top: 1px solid rgb(226, 232, 240); padding-top: 4px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="title">${escapeHtml(title)}</div>
            <div class="subtitle">Multi-Tenant Infrastructure & Branch Directory · SuperAdmin Governance</div>
          </div>
          <div class="meta">
            <div><strong>Generated:</strong> ${escapeHtml(dateStr)}</div>
            <div><strong>Classification:</strong> Confidential SuperAdmin Export</div>
          </div>
        </div>
        <div class="kpi-strip">
          <div class="kpi-chip"><span>Total Branches</span><strong>${escapeHtml(branches.length)}</strong></div>
          <div class="kpi-chip"><span>Active Branches</span><strong>${escapeHtml(activeCount)}</strong></div>
          <div class="kpi-chip"><span>Total Seating Capacity</span><strong>${escapeHtml(totalCapacity.toLocaleString(locale))}</strong></div>
          <div class="kpi-chip"><span>Member Dues</span><strong>${escapeHtml(totalDuesText)}</strong></div>
        </div>
        <table>
          <thead>
            <tr>
              <th scope="col" style="width: 10%;">Code</th>
              <th scope="col" style="width: 22%;">Branch Name</th>
              <th scope="col" style="width: 20%;">Tenant / Library</th>
              <th scope="col" style="width: 12%;">City</th>
              <th scope="col" style="width: 10%;">Status</th>
              <th scope="col" style="width: 8%;">Capacity</th>
              <th scope="col" style="width: 9%;">Students</th>
              <th scope="col" style="width: 9%;">Dues (INR)</th>
            </tr>
          </thead>
          <tbody>
            ${branches.map((b) => `
              <tr>
                <td><strong>${escapeHtml(b.code)}</strong></td>
                <td>${escapeHtml(b.name)}</td>
                <td>${escapeHtml(b.libraryName)}</td>
                <td>${escapeHtml(b.city)}</td>
                <td><span class="badge ${b.status === 'active' ? 'badge-active' : b.status === 'suspended' ? 'badge-suspended' : 'badge-closed'}">${escapeHtml(formatBranchStatusLabel(b.status))}</span></td>
                <td>${escapeHtml(b.capacity)}</td>
                <td>${escapeHtml(b.activeMembers)}</td>
                <td>${escapeHtml(formatBranchMoney(b.memberDues, b.currency))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="footer"><span>Library SaaS System · SuperAdmin Governance</span><span>Confidential — Internal System Output</span></div>
        <script>window.onload = function() { window.print(); }</script>
      </body></html>`.trim();

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

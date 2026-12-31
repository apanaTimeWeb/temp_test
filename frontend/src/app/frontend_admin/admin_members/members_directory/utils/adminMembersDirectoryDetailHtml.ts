import type { ReceiptPreview, WaiverSlipPreview } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryDetailData';
import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';

const esc = (v: string) => v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const BASE_STYLE = '@page{size:portrait;margin:12mm}body{font-family:system-ui,-apple-system,sans-serif;color:#0f172a;padding:24px;max-width:720px;margin:0 auto}.header{border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:16px;display:flex;justify-content:space-between}.title{font-size:20px;font-weight:700}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{padding:8px 12px;border:1px solid #cbd5e1;font-size:12px;text-align:left}th{background:#f1f5f9;font-weight:700}.badge{display:inline-block;background:#e0f2fe;color:#0369a1;padding:4px 10px;border-radius:6px;font-weight:600;font-size:12px;margin-bottom:12px}.amount-box{background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:14px;margin:16px 0;text-align:center}.val{font-size:24px;font-weight:800;color:#15803d}.verified{background:#f0fdf4;border:1px solid #86efac;color:#166534;padding:10px;border-radius:8px;text-align:center;font-size:12px;font-weight:600;margin-top:16px}.footer{margin-top:36px;border-top:1px solid #cbd5e1;padding-top:18px;display:flex;justify-content:space-between;font-size:12px;color:#64748b}.sig-line{width:180px;border-top:1px solid #334155;margin-top:32px;text-align:center;padding-top:4px;font-weight:700}';

function openPrintPopup(html: string, size = 'width=900,height=700'): boolean {
  if (typeof window === 'undefined') return false;
  const popup = window.open('', '_blank', size);
  if (!popup) { window.print(); return true; }
  popup.opener = null;
  popup.document.open?.();
  popup.document.write(html);
  popup.document.close();
  return true;
}

const wrapHtml = (title: string, body: string, autoPrint: boolean) =>
  `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>${BASE_STYLE}</style></head><body>${body}${autoPrint ? '<script>window.onload=function(){window.print();};</script>' : ''}</body></html>`;

export function printMemberDossierHtml(member: AdminMembersMember): void {
  const body = `<div class="header"><div><div class="title">Library Network · Member Dossier</div><p>Confidential Admin Record · ID: ${esc(member.id)}</p></div><div><p><strong>Status:</strong> ${esc(member.status)}</p><p><strong>Generated:</strong> ${new Date().toLocaleDateString('en-IN')}</p></div></div>
    <table>
      <tr><th>Full Name</th><td>${esc(member.name)}</td><th>Member ID</th><td>${esc(member.id)}</td></tr>
      <tr><th>Email</th><td>${esc(member.email)}</td><th>Phone</th><td>${esc(member.phone)}</td></tr>
      <tr><th>Branch</th><td>${esc(member.branch || '—')}</td><th>Seat / Shift</th><td>${esc(member.seat || '—')} · ${esc(member.shift || '—')}</td></tr>
      <tr><th>Plan</th><td>${esc(member.plan)}</td><th>Expiry Date</th><td>${esc(member.expiryDate || '—')}</td></tr>
      <tr><th>Fee Status</th><td>${esc(member.feeStatus || 'Paid')}</td><th>Locker</th><td>${esc(member.locker || '—')}</td></tr>
    </table>`;
  openPrintPopup(wrapHtml(`Member Dossier - ${esc(member.name)} (${esc(member.id)})`, body, true));
}

export function printWaiverSlipHtml(member: AdminMembersMember, slip: WaiverSlipPreview): void {
  const body = `<div class="header"><div><div class="title">Library Management Network</div><p>Official Discretionary Fee Concession &amp; Waiver Order</p></div></div>
    <div class="badge">OFFICIAL ADMIN CREDIT ORDER: ${esc(slip.id)}</div>
    <table>
      <tr><th>Order Reference</th><td><strong>${esc(slip.id)}</strong></td></tr>
      <tr><th>Student Name</th><td><strong>${esc(member.name)} (${esc(member.id)})</strong></td></tr>
      <tr><th>Branch Allotted</th><td>${esc(member.branch || '—')}</td></tr>
      <tr><th>Waiver Category</th><td>${esc(slip.category)}</td></tr>
      <tr><th>Sanction Date</th><td>${esc(slip.date)}</td></tr>
      <tr><th>Admin Justification</th><td>${esc(slip.reason)}</td></tr>
    </table>
    <div class="amount-box"><div style="font-size:12px;font-weight:600;color:#166534;text-transform:uppercase">Sanctioned Waiver / Discount Amount</div><div class="val">${esc(slip.amount)}</div><div style="font-size:12px;color:#15803d;margin-top:4px">Adjusted against student dues via Admin Credit Authority</div></div>
    <div class="footer"><div><p>Issued by: Central Operations Administration</p><p>Policy: Section 4(B) - Discretionary Concession Rules</p></div><div class="sig-line">Master Admin Authorization</div></div>`;
  openPrintPopup(wrapHtml(`Special Concession Order - ${esc(slip.id)}`, body, true), 'width=800,height=600');
}

function buildReceiptHtml(member: AdminMembersMember, receipt: ReceiptPreview, autoPrint: boolean): string {
  const safeId = esc(receipt.id);
  const body = `<div class="header"><div><div class="title">Library Network · Payment Receipt</div><p>Receipt #${safeId} · Generated ${esc(new Date().toLocaleDateString('en-IN'))}</p></div></div>
    <table>
      <tr><th>Receipt Number</th><td><strong>${safeId}</strong></td></tr>
      <tr><th>Member Name</th><td>${esc(member.name)} (${esc(member.memberCode ?? member.id)})</td></tr>
      <tr><th>Billing Date</th><td>${esc(receipt.date)}</td></tr>
      <tr><th>Particulars</th><td>${esc(receipt.title)}</td></tr>
      <tr><th>Payment Mode</th><td>${esc(receipt.mode)}</td></tr>
      <tr><th>Transaction Ref</th><td>${esc(receipt.ref || '—')}</td></tr>
      <tr><th>Net Amount Settled</th><td class="val">${esc(receipt.amount)}</td></tr>
    </table>
    <div class="verified">Recorded in Library Ledger (Ref: ${esc(receipt.ref || safeId)})</div>`;
  return wrapHtml(`Receipt - ${safeId}`, body, autoPrint);
}

export const printReceiptSlipHtml = (member: AdminMembersMember, receipt: ReceiptPreview): boolean =>
  openPrintPopup(buildReceiptHtml(member, receipt, true), 'width=800,height=640');

export function downloadReceiptSlipHtml(member: AdminMembersMember, receipt: ReceiptPreview): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const blob = new Blob([buildReceiptHtml(member, receipt, false)], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: `receipt_${receipt.id.replace(/[^a-zA-Z0-9_-]/g, '_')}.html` });
  document.body.appendChild(link); link.click(); document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

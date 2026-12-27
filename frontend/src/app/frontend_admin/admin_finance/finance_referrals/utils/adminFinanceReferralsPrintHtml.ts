import type { AdminFinanceDemoReferrer, ReferralPayoutVoucher } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { formatAdminFinanceCurrency } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/AdminFinanceReferralsFormat';
import { formatAdminFinanceReferralsInr } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/formatAdminFinanceReferralsInr';

function escapeReferralsHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function printReferralsLeaderboard(
  filteredReferrers: readonly AdminFinanceDemoReferrer[],
  branchLabel: string,
  timeRangeLabel: string,
) {
  if (typeof window === 'undefined') return;
  const printWindow = window.open('', '_blank', 'width=850,height=750');
  if (!printWindow) { window.print(); return; }
  printWindow.opener = null;
  const html = `
    <!DOCTYPE html><html><head><title>Library Management - Referral Rewards Leaderboard</title>
      <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 15px; font-size: 12px; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #4f46e5; padding-bottom: 10px; margin-bottom: 15px; }
        .title { font-size: 18px; font-weight: 800; color: #4338ca; text-transform: uppercase; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 10px; }
        th { background: #4f46e5; color: #fff; padding: 8px; text-align: left; font-size: 11px; }
        td { padding: 8px; border-bottom: 1px solid #e2e8f0; } tr:nth-child(even) { background-color: #f8fafc; }
        .footer { border-top: 1px solid #e2e8f0; margin-top: 20px; padding-top: 10px; font-size: 10px; color: #94a3b8; text-align: center; }
      </style>
    </head>
    <body>
      <div class="header">
        <div><div class="title">LIBRARY MANAGEMENT</div><div style="font-size: 11px; color: #64748b;">Referral Rewards Program & Student Leaderboard · ${escapeReferralsHtml(timeRangeLabel)}</div></div>
        <div style="text-align: right; font-size: 11px; color: #64748b;"><div>Scope: ${escapeReferralsHtml(branchLabel)}</div><div>Generated: ${escapeReferralsHtml(new Date().toLocaleDateString('en-IN'))}</div></div>
      </div>
      <table><thead><tr><th>Rank</th><th>Referrer Name</th><th>Smart ID</th><th>Referred Count</th><th style="text-align: right;">Total Bonus</th><th style="text-align: right;">Redeemed</th><th style="text-align: right;">Balance</th></tr></thead>
      <tbody>${filteredReferrers.map((r, i) => {
        const ccy = r.currency ?? 'INR';
        return `<tr><td>#${i + 1}</td><td><strong>${escapeReferralsHtml(r.name)}</strong></td><td>${escapeReferralsHtml(r.smartId)}</td><td>${r.referredNames.length} students</td><td style="text-align: right; font-weight: bold; color: #15803d;">${escapeReferralsHtml(formatAdminFinanceCurrency(r.bonusEarned, ccy))}</td><td style="text-align: right;">${escapeReferralsHtml(formatAdminFinanceCurrency(r.redeemed, ccy))}</td><td style="text-align: right; font-weight: bold;">${escapeReferralsHtml(formatAdminFinanceCurrency(r.balance, ccy))}</td></tr>`;
      }).join('')}</tbody></table>
      <div class="footer"><p>Smart Library Student Ambassador & Referral Program · Certified by Accounts</p></div>
      <script>window.onload = function() { window.print(); };</script>
    </body></html>
  `;
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

export function buildReferralVoucherPrintHtml(voucher: ReferralPayoutVoucher, amountRupees: number, libraryName?: string) {
  const brandLabel = libraryName?.trim() || 'Library';
  return `
    <!DOCTYPE html><html><head><title>Referral Bonus Payout Voucher - ${escapeReferralsHtml(voucher.voucherId)}</title>
      <style>
        @page { size: A5 landscape; margin: 10mm; }
        body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 15px; font-size: 12px; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #059669; padding-bottom: 8px; margin-bottom: 12px; }
        .logo { font-size: 16px; font-weight: 800; color: #047857; text-transform: uppercase; }
        .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; text-transform: uppercase; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 15px; }
        .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; }
        .box-title { font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase; margin-bottom: 4px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 11px; }
        th { background: #047857; color: #fff; padding: 6px; text-align: left; } td { padding: 6px; border-bottom: 1px solid #e2e8f0; }
        .net-box { background: #ecfdf5; border: 2px solid #059669; border-radius: 6px; padding: 10px; text-align: right; margin-bottom: 15px; }
        .footer { border-top: 1px solid #e2e8f0; padding-top: 15px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; margin-top: 25px; }
        .signature-box { width: 180px; border-top: 1px solid #000; text-align: center; padding-top: 4px; }
      </style>
    </head>
    <body>
      <div class="header">
        <div><div class="logo">${escapeReferralsHtml(brandLabel)}</div><div style="font-size: 11px; color: #64748b;">Referral Rewards & Student Payout Department · Branch: ${escapeReferralsHtml(voucher.branch)}</div></div>
        <div style="text-align: right;"><span class="badge" style="background:#dcfce7; color:#15803d;">REFERRAL PAYOUT VOUCHER</span><div style="font-size: 12px; font-weight: bold; margin-top: 4px;">Voucher: ${escapeReferralsHtml(voucher.voucherId)}</div><div style="font-size: 10px; color: #64748b;">Date: ${escapeReferralsHtml(voucher.disbursedAt)}</div></div>
      </div>
      <div class="grid">
        <div class="box"><div class="box-title">Student Beneficiary</div><div style="font-size: 13px; font-weight: bold;">${escapeReferralsHtml(voucher.studentName)}</div><div>Smart ID: <strong>${escapeReferralsHtml(voucher.smartId)}</strong></div><div>Branch: ${escapeReferralsHtml(voucher.branch)}</div></div>
        <div class="box"><div class="box-title">Settlement Channel</div><div>Mode: <strong>${voucher.mode === 'fee_adjustment' ? 'Fee Credit Note (apply manually on next fee receipt)' : 'Direct Reward Payout (' + escapeReferralsHtml(voucher.subChannel || 'UPI') + ')'}</strong></div>${voucher.invoiceCreditNote ? `<div>Credit Note Ref: <strong>${escapeReferralsHtml(voucher.invoiceCreditNote)}</strong></div>` : ''}${voucher.utrReference ? `<div>Transaction UTR: <strong>${escapeReferralsHtml(voucher.utrReference)}</strong></div>` : ''}<div>Authorized By: <strong>${escapeReferralsHtml(voucher.authorizedBy)}</strong></div></div>
      </div>
      <table><thead><tr><th>Disbursement Particulars</th><th style="text-align: right;">Amount (${escapeReferralsHtml(voucher.currency ?? 'INR')})</th></tr></thead>
      <tbody><tr><td>Referral Bonus Earned Clearance (${escapeReferralsHtml(voucher.studentName)})</td><td style="text-align: right; font-family: monospace; font-size: 13px; font-weight: bold;">${escapeReferralsHtml(formatAdminFinanceReferralsInr(amountRupees, 2, voucher.currency ?? 'INR'))}</td></tr>${voucher.notes ? `<tr><td colspan="2" style="color: #64748b; font-size: 10px;"><strong>Accounting Remarks:</strong> ${escapeReferralsHtml(voucher.notes)}</td></tr>` : ''}</tbody></table>
      <div class="net-box"><span style="font-size: 12px; color: #065f46; font-weight: bold;">TOTAL DISBURSED BONUS: </span><span style="font-size: 18px; font-weight: 800; color: #047857;">${escapeReferralsHtml(formatAdminFinanceReferralsInr(amountRupees, 2, voucher.currency ?? 'INR'))}</span></div>
      <div class="footer"><div class="signature-box"><span>Student Signature / Acknowledgement</span><br/><small style="color: #64748b;">(${escapeReferralsHtml(voucher.studentName)})</small></div><div class="signature-box"><span>Admin / Cashier Signature</span><br/><small style="color: #64748b;">(${escapeReferralsHtml(brandLabel)} Accounts)</small></div></div>
      <script>window.onload = function() { window.print(); };</script>
    </body></html>
  `;
}

import type { ManagerDashboardReportsData } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';

function escapeReportCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safeText = !isFiniteNumber && /^[\u0000-\u0020]*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

function maskMemberName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '—';
  const first = Array.from(trimmed)[0] ?? '';
  return `${first}***`;
}

function toAsciiSlug(input: string): string {
  const slug = input.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return slug || 'report';
}

export function formatManagerReportsLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Exports all branch performance report sections as formula-safe CSV with ASCII filenames, dynamic currency, and masked PII. */
export function exportManagerDashboardReportsCsv(
  data: ManagerDashboardReportsData,
  activeDateScope: string,
  locale = 'en-IN',
  fileScopeSlug?: string,
  workspaceTitle?: string,
): void {
  const generatedOn = new Date().toLocaleString(locale);
  const currency = data.shiftProfitabilityRows?.[0]?.currency ?? 'INR';
  const sections: string[] = [];
  const reportBanner = workspaceTitle?.trim()
    ? `${workspaceTitle.trim()} — BRANCH PERFORMANCE REPORT`
    : 'BRANCH PERFORMANCE REPORT';

  sections.push(escapeReportCsvCell(reportBanner));
  sections.push(`${escapeReportCsvCell('Report Date Scope')},${escapeReportCsvCell(activeDateScope)}`);
  sections.push(`${escapeReportCsvCell('Report Currency')},${escapeReportCsvCell(currency)}`);
  sections.push(`${escapeReportCsvCell('Report Generated At')},${escapeReportCsvCell(generatedOn)}`);
  sections.push(``);

  sections.push(`"--- 1. EXECUTIVE KPI SUMMARY ---"`);
  sections.push(`"Metric","Value","Trend / Trajectory"`);
  data.kpiCards.forEach((c) => sections.push([c.title, c.value, c.trend || '—'].map(escapeReportCsvCell).join(',')));
  sections.push(``);

  if (data.shiftProfitabilityRows && data.shiftProfitabilityRows.length > 0) {
    sections.push(`"--- 2. SHIFT-WISE REVENUE & PROFITABILITY BREAKDOWN ---"`);
    sections.push(`"Shift Name","Hours","Enrolled Students","Currency","Monthly Fee Rate","Gross Revenue","Collection Rate","Profitability Margin"`);
    let totalRev = 0;
    let totalStudents = 0;
    const sameCurrency = data.shiftProfitabilityRows.every((r) => (r.currency ?? currency) === currency);
    data.shiftProfitabilityRows.forEach((r) => {
      totalRev += r.grossRevenue;
      totalStudents += r.studentsCount;
      sections.push([r.shift, r.timing, r.studentsCount, r.currency ?? currency, r.monthlyRate, r.grossRevenue, r.collectionRate ?? '—', r.marginRating ?? '—'].map(escapeReportCsvCell).join(','));
    });
    sections.push(['TOTAL SUMMARY', 'All Shifts', totalStudents, sameCurrency ? currency : 'MIXED', '—', sameCurrency ? totalRev : '—', '—', '—'].map(escapeReportCsvCell).join(','));
    sections.push(``);
  }

  sections.push(`"--- 3. SHIFT OCCUPANCY UTILIZATION ---"`);
  sections.push(`"Shift","Occupancy Rate"`);
  data.occupancyData.forEach((s) => sections.push([s.name, `${s.value}%`].map(escapeReportCsvCell).join(',')));
  sections.push(``);

  sections.push(`"--- 4. MEMBER GROWTH TREND ---"`);
  sections.push(`"Date","Joined","Exited"`);
  data.growthData.forEach((g) => sections.push([g.date, g.joined, g.exited].map(escapeReportCsvCell).join(',')));
  sections.push(``);

  sections.push(`"--- 5. DAILY ATTENDANCE AVERAGE ---"`);
  sections.push(`"Date","Average Attendance %"`);
  data.attendanceData.forEach((a) => sections.push([a.day, `${a.avg}%`].map(escapeReportCsvCell).join(',')));
  sections.push(``);

  sections.push(`"--- 6. COMPLAINTS BY STATUS ---"`);
  sections.push(`"Status","Count"`);
  data.complaintsData.forEach((c) => sections.push([c.name, c.value].map(escapeReportCsvCell).join(',')));
  sections.push(``);

  sections.push(`"--- 7. ABSENTEE SUMMARY (MASKED PII) ---"`);
  sections.push(`"Member","Smart ID","Shift","Days Absent","Last Present Date"`);
  data.absenteeRows.forEach((ab) => sections.push([maskMemberName(ab.name), ab.smartId, ab.shift, ab.daysAbsent, ab.lastPresent || '—'].map(escapeReportCsvCell).join(',')));
  sections.push(``);

  sections.push(`"--- 8. ENQUIRY CONVERSION ---"`);
  sections.push(`"Month","New Enquiries","Converted","Rate"`);
  data.conversionRows.forEach((c) => sections.push([c.month, c.newEnq, c.converted, c.rate].map(escapeReportCsvCell).join(',')));
  sections.push(``);

  sections.push(`"--- 9. SEAT UTILIZATION ---"`);
  sections.push(`"Shift","Occupancy","Timing"`);
  data.seatRows.forEach((s) => sections.push([s.shift, s.occupancy, s.avgDuration].map(escapeReportCsvCell).join(',')));
  sections.push(``);

  sections.push(`"--- 10. LOCKER UTILIZATION ---"`);
  sections.push(`"Locker Type","Occupied","Total","Occupancy %"`);
  data.lockerRows.forEach((l) => sections.push([l.type, l.occupied, l.total, l.pct].map(escapeReportCsvCell).join(',')));
  sections.push(``);

  sections.push(`"--- 11. MAINTENANCE LOGS ---"`);
  sections.push(`"Item","Location","Reported Date","Status"`);
  data.maintenanceRows.forEach((m) => sections.push([m.item, m.location || '—', m.reported || '—', m.status ?? m.priority ?? '—'].map(escapeReportCsvCell).join(',')));

  const csvContent = `\uFEFF${sections.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `manager_report_${toAsciiSlug(fileScopeSlug ?? activeDateScope)}_${formatManagerReportsLocalIsoDate(new Date())}.csv`;
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

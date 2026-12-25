import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';

function escapeCell(value: string | number | boolean): string {
  const raw = String(value);
  const text = typeof value === 'string' && /^[\s]*[=+@-]/.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function serializeAdminShiftsCsv(rows: readonly AdminShiftsShift[]): string {
  const columns = [
    ['id', (row: AdminShiftsShift) => row.id],
    ['name', (row: AdminShiftsShift) => row.name],
    ['start_time', (row: AdminShiftsShift) => row.startTime],
    ['end_time', (row: AdminShiftsShift) => row.endTime],
    ['occupancy', (row: AdminShiftsShift) => row.occupancy],
    ['capacity', (row: AdminShiftsShift) => row.capacity],
    ['active', (row: AdminShiftsShift) => row.active],
    ['branch_name', (row: AdminShiftsShift) => row.branchName ?? ''],
    ['monthly_price', (row: AdminShiftsShift) => row.monthlyPrice ?? ''],
    ['currency', (row: AdminShiftsShift) => row.currency ?? ''],
  ] as const satisfies readonly (readonly [string, (row: AdminShiftsShift) => string | number | boolean])[];
  return '\uFEFF' + [columns.map(([header]) => header).join(','), ...rows.map((row) => columns.map(([, value]) => escapeCell(value(row))).join(','))].join('\r\n');
}

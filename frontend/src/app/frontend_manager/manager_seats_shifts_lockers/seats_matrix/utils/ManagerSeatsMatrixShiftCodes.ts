// RESPONSIBILITY: Compute collision-free short LED badge codes for branch shifts (e.g., Noon -> No, Night -> Ni).
import type { SeatMatrixBranchShift } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';

export function buildShiftLedCodeMap(shifts: readonly SeatMatrixBranchShift[]): Map<string, string> {
  const counts = new Map<string, number>();
  for (const shift of shifts) {
    const first = (shift.name.trim()[0] || '?').toUpperCase();
    counts.set(first, (counts.get(first) ?? 0) + 1);
  }
  const map = new Map<string, string>();
  const used = new Set<string>();
  for (const shift of shifts) {
    const cleaned = shift.name.trim().replace(/\s+/g, '');
    const first = (cleaned[0] || '?').toUpperCase();
    const key = shift.id || shift.name;
    let code = first;
    if ((counts.get(first) ?? 0) > 1 && cleaned.length >= 2) {
      const two = `${first}${cleaned[1].toLowerCase()}`;
      code = !used.has(two) ? two : cleaned.slice(0, Math.min(3, cleaned.length));
    }
    used.add(code);
    map.set(key, code);
  }
  return map;
}

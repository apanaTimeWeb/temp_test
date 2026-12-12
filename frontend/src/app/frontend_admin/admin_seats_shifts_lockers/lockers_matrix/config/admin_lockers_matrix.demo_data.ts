import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_seats_shifts_lockers/lockers_matrix/types/AdminLockersMatrixTypes';

const DEMO_STUDENT_NAMES = [
  'Aarav Sharma', 'Aditi Rao', 'Ananya Gupta', 'Aryan Verma', 'Bhavya Mishra',
  'Dev Patel', 'Diya Sen', 'Ishaan Malhotra', 'Kavya Nair', 'Manish Joshi',
  'Neha Choudhary', 'Pranav Kulkarni', 'Pooja Reddy', 'Rohan Saxena', 'Riya Kapoor',
  'Sahil Khan', 'Sanya Singhania', 'Siddharth Jain', 'Sneha Pillai', 'Tanvi Bhatia',
];

export function generateFallbackLockerMatrix(): AdminLockersLockerMatrixViewModel[] {
  const lockers: AdminLockersLockerMatrixViewModel[] = [];
  for (let i = 1; i <= 24; i++) {
    const lockerId = String(i).padStart(2, '0');
    let status: AdminLockersLockerMatrixViewModel['status'] = 'occupied';
    if (i === 3 || i === 7 || i === 13 || i === 19 || i === 23) status = 'free';
    else if (i === 11) status = 'maintenance';
    const isAssigned = status === 'occupied';
    lockers.push({
      id: lockerId,
      uuid: `locker-dt-${lockerId}`,
      status,
      student: isAssigned ? DEMO_STUDENT_NAMES[(i - 1) % DEMO_STUDENT_NAMES.length] : undefined,
      smartId: isAssigned ? `SL-DT-${1000 + i}` : undefined,
      phone: isAssigned ? `98765${String(43210 + i).slice(-5)}` : undefined,
      shift: isAssigned ? 'Full Day Dedicated' : undefined,
      expiry: isAssigned ? '2026-05-31' : undefined,
      branchId: 'BR-001',
      branchName: 'Downtown Central',
      allottedByManager: isAssigned ? 'Rohan Sharma (Manager)' : undefined,
      allottedDate: isAssigned ? '2026-04-01' : undefined,
    });
  }
  for (let i = 25; i <= 36; i++) {
    const lockerId = String(i).padStart(2, '0');
    let status: AdminLockersLockerMatrixViewModel['status'] = 'occupied';
    if (i === 26 || i === 29 || i === 33 || i === 35) status = 'free';
    else if (i === 32) status = 'maintenance';
    const isAssigned = status === 'occupied';
    lockers.push({
      id: lockerId,
      uuid: `locker-ws-${lockerId}`,
      status,
      student: isAssigned ? DEMO_STUDENT_NAMES[(i + 2) % DEMO_STUDENT_NAMES.length] : undefined,
      smartId: isAssigned ? `SL-WS-${2000 + i}` : undefined,
      phone: isAssigned ? `98765${String(54321 + i).slice(-5)}` : undefined,
      shift: isAssigned ? 'Morning Shift' : undefined,
      expiry: isAssigned ? '2026-06-15' : undefined,
      branchId: 'BR-002',
      branchName: 'Westside Branch',
      allottedByManager: isAssigned ? 'Priya Patel (Admin)' : undefined,
      allottedDate: isAssigned ? '2026-04-05' : undefined,
    });
  }
  return lockers;
}

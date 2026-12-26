import type { AdminSeatsSeatStatus } from '@/app/frontend_admin/admin_seats/seats_management/constants/AdminSeatsManagementConstants';
import type { ReactNode } from 'react';

export type AdminSeatsManagementScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';

export type SeatStatus = AdminSeatsSeatStatus;

export interface Seat {
  id: string;
  seatNo: string;
  branch: string;
  branchId?: string;
  shiftId?: string | null;
  zoneLabel?: string;
  maintenanceNote?: string;
  status: AdminSeatsSeatStatus;
  assignedTo: string;
  lastMaintenance: string;
}

export interface AdminSeatsManagementHarnessProps {
  children: ReactNode;
  scenario?: AdminSeatsManagementScenario;
}

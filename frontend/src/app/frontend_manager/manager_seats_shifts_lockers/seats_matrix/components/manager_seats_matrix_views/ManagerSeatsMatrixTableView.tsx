'use client';
import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { getDistinctSeatOccupants } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixOccupants';
import { ArrowDown,ArrowUp,ArrowUpDown,ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type SeatSortField = 'id' | 'wing' | 'shift' | 'status' | 'student' | 'studentGender';

interface ManagerSeatsMatrixTableViewProps {
  filteredTableSeats: SeatData[];
  paginatedTableSeats: SeatData[];
  searchQuery?: string;
  setSearchQuery?: (val: string) => void;
  statusFilter?: string;
  setStatusFilter?: (val: string) => void;
  genderFilter?: 'all' | 'Male' | 'Female';
  setGenderFilter?: (val: 'all' | 'Male' | 'Female') => void;
  sortField: SeatSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: SeatSortField) => void;
  onSelectSeat: (seat: SeatData) => void;
  onViewStudentProfile?: (seat: SeatData) => void;
  shiftLabel: (val?: string) => string;
  page: number;
  pageSize: number;
  totalTablePages: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newPageSize: number) => void;
}

export function ManagerSeatsMatrixTableView({
  filteredTableSeats,
  paginatedTableSeats,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  genderFilter,
  setGenderFilter,
  sortField,
  sortDirection,
  onToggleSort,
  onSelectSeat,
  onViewStudentProfile,
  shiftLabel,
  page,
  pageSize,
  totalTablePages,
  onPageChange,
  onPageSizeChange,
}: ManagerSeatsMatrixTableViewProps) {
  const tManagerUi = useTranslations('manager.manager_seat_matrix.ui');

  const renderSortableHeader = (field: SeatSortField, label: string, widthClass: string) => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className={`py-3 px-4 ${widthClass}`}
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className="group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-1 -mx-1"
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown size={14} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-colors shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-3.5 sm:p-5 space-y-4 shadow-sm">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-border pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-text-primary">Seat Directory & Roster Table</h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Unified tabular seat registry with instant allocation & maintenance controls
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-surface border border-border text-text-secondary shrink-0">
          {filteredTableSeats.length} seats registered
        </span>
      </div>

      <div className="w-full overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
        <table className="mgr-table min-w-[680px] w-full text-left text-sm">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-floating text-text-secondary text-xs uppercase font-semibold">
              {renderSortableHeader('id', 'Seat ID', 'w-1/12')}
              {renderSortableHeader('wing', 'Wing / Zone', 'w-2/12')}
              {renderSortableHeader('shift', 'Shift', 'w-2/12')}
              {renderSortableHeader('status', 'Status', 'w-2/12')}
              {renderSortableHeader('student', 'Assigned Student', 'w-2/12')}
              {renderSortableHeader('studentGender', 'Gender', 'w-2/12')}
              <th className="py-3 px-4 w-1/12 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedTableSeats.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-text-secondary">
                  No seats matching current criteria.
                </td>
              </tr>
            ) : (
              Array.from(new Map(paginatedTableSeats.map((s) => [s.uuid || s.id, s])).values()).map((seat, idx) => {
                const occupants = getDistinctSeatOccupants(seat);
                const isShared = occupants.length > 1;
                return (
                <tr key={`${seat.uuid || seat.id}-${seat.shiftId || seat.shift || ''}-${seat.smartId || idx}`} className="border-b border-border hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-text-primary">
                    <div className="inline-flex items-center gap-1.5">
                      <span>{seat.id}</span>
                      {isShared && (
                        <span
                          data-testid={`manager_seats_matrix-table-shared-${seat.id}`}
                          className="rounded-full border border-border-focus bg-primary-subtle px-1.5 py-0.5 text-xs font-bold text-primary-text whitespace-nowrap"
                        >
                          {occupants.length} Students
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-text-secondary text-xs">{seat.wing || '—'}</td>
                  <td className="py-3 px-4 text-xs">
                    {occupants.length > 0 ? (
                      <div className="space-y-1.5">
                        {occupants.map((occ) => (
                          <div key={`shift-${occ.key}`} className="text-text-primary font-medium leading-tight">
                            {occ.shifts.length > 0 ? occ.shifts.map((sh) => shiftLabel(sh)).join(' + ') : shiftLabel(seat.shift)}
                          </div>
                        ))}
                      </div>
                    ) : (
                      shiftLabel(seat.shift)
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${seat.status === 'free'
                        ? 'bg-success-bg text-success-text border border-success'
                        : seat.status === 'occupied'
                          ? 'bg-danger-bg text-danger-text border border-danger'
                        : seat.status === 'expiring'
                          ? 'bg-warning-bg text-warning-text border border-warning'
                          : seat.status === 'reserved'
                            ? 'bg-info-bg text-info-text border border-info'
                            : seat.status === 'broken'
                              ? 'bg-danger-bg text-danger-text border border-danger'
                              : seat.status === 'maintenance'
                                ? 'bg-secondary text-text-secondary border border-border'
                                : 'bg-floating text-text-secondary border border-border'
                        }`}
                    >
                      {seat.status === 'free'
                        ? tManagerUi('available')
                        : seat.status === 'occupied'
                          ? tManagerUi('occupied')
                          : seat.status === 'expiring'
                            ? tManagerUi('expiring_soon')
                            : seat.status === 'reserved'
                              ? tManagerUi('reserved')
                              : seat.status === 'broken'
                                ? tManagerUi('broken')
                                : seat.status === 'maintenance'
                                  ? tManagerUi('maintenance')
                                  : 'Unknown'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {occupants.length > 0 ? (
                      <div className="space-y-1.5">
                        {occupants.map((occ) => {
                          const focusedSeat: SeatData = { ...seat, student: occ.student, smartId: occ.smartId, studentGender: occ.studentGender, expiry: occ.expiry, shift: occ.shifts.join(' + ') || seat.shift };
                          return (
                            <div key={`occ-${occ.key}`} className="flex items-center justify-between group max-w-[220px]">
                              <div className="min-w-0">
                                <button type="button" onClick={() => (onViewStudentProfile ? onViewStudentProfile(focusedSeat) : onSelectSeat(focusedSeat))} className="font-semibold text-text-primary block leading-tight hover:text-primary-text hover:underline text-left cursor-pointer motion-safe:transition-colors truncate" title={`Preview Profile & KYC of ${occ.student}`}>
                                  {occ.student}
                                </button>
                                <span className="text-xs text-text-secondary font-mono">{occ.smartId || '—'}</span>
                              </div>
                              {onViewStudentProfile && (
                                <button type="button" onClick={() => onViewStudentProfile(focusedSeat)} title={`Directly View Profile & KYC of ${occ.student}`} className="opacity-70 group-hover:opacity-100 p-1 rounded-md text-text-primary hover:bg-primary-subtle motion-safe:transition-all cursor-pointer ml-1.5 shrink-0">
                                  <ShieldCheck size={14} />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-text-secondary text-xs italic">— Unassigned —</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {occupants.length > 0 ? (
                      <div className="space-y-1.5">
                        {occupants.map((occ) => (
                          <div key={`gender-${occ.key}`}>
                            {occ.studentGender ? (
                              <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full font-semibold border ${occ.studentGender === 'Female' ? 'bg-primary-subtle text-text-primary border-border' : 'bg-surface text-text-secondary border-border'}`}>
                                {occ.studentGender === 'Female' ? '👩 Female' : '👨 Male'}
                              </span>
                            ) : (
                              <span className="text-text-secondary text-xs">—</span>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : <span className="text-text-secondary text-xs">—</span>}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5 justify-end">
                      {seat.student && onViewStudentProfile && (
                        <button type="button" onClick={() => onViewStudentProfile(seat)} className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-lg text-text-primary hover:bg-primary-subtle border border-primary motion-safe:transition-all cursor-pointer" title={`Direct Profile & KYC of ${seat.student}`}>
                          <ShieldCheck size={12} /><span className="hidden sm:inline">Profile</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectSeat(seat)}
                        className="mgr-btn-ghost text-xs px-2.5 py-1 text-text-primary hover:text-info cursor-pointer"
                      >
                        Manage
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border text-xs text-text-secondary">
        <span>
          Showing {filteredTableSeats.length === 0 ? 0 : page * pageSize + 1}–
          {Math.min((page + 1) * pageSize, filteredTableSeats.length)} of {filteredTableSeats.length} results
        </span>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-1.5">
            <label htmlFor="rows-per-page-seats-matrix" className="text-xs text-text-secondary whitespace-nowrap">
              Rows per page:
            </label>
            <select
              id="rows-per-page-seats-matrix"
              name="pageSize"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded border border-border bg-surface px-2 min-h-11 text-xs text-text-primary"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => onPageChange(Math.max(0, page - 1))}
              className="mgr-btn-ghost text-xs px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs text-text-secondary px-1 whitespace-nowrap">
              Page {page + 1} of {totalTablePages}
            </span>
            <button
              type="button"
              disabled={page >= totalTablePages - 1}
              onClick={() => onPageChange(Math.min(totalTablePages - 1, page + 1))}
              className="mgr-btn-ghost text-xs px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


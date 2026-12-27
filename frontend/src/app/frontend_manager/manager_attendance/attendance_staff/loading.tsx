// RESPONSIBILITY: Route-level loading skeleton for attendance_staff.

export default function ManagerAttendanceStaffLoading() {
  return (
    <section className="space-y-6 p-4 sm:p-6 min-h-96" aria-busy="true" data-testid="manager_attendance_staff-route-loading">
      <div className="h-10 w-64 rounded-lg bg-surface-highlight" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-24 rounded-xl bg-surface-highlight" />
        <div className="h-24 rounded-xl bg-surface-highlight" />
        <div className="h-24 rounded-xl bg-surface-highlight" />
        <div className="h-24 rounded-xl bg-surface-highlight" />
      </div>
      <div className="h-64 rounded-xl bg-surface-highlight" />
    </section>
  );
}

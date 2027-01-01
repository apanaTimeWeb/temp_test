// RESPONSIBILITY: Unbounded human-readable PostgreSQL branch exit sheet queries (NO LIMIT 5000 truncation, zero secrets).
// FLOW: bundle.helper.ts -> exit-queries.helper.ts -> ExcelJS workbook sheets

import type { DataSource } from 'typeorm';

import {
  type ExitMediaRef,
  type ExitSheetData,
  fmtDate,
  fmtIst,
  safeFilePart,
  toRupees,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-exit-meta-queries.helper.js';

export type { ExitMediaRef, ExitSheetData };

export async function queryBranchExitSheetsAsync(
  ds: DataSource,
  libraryId: string,
  branchId: string | null,
  includeMedia: boolean,
): Promise<{ sheets: ExitSheetData[]; mediaRefs: ExitMediaRef[]; kpis: Record<string, string | number> }> {
  const params: string[] = [libraryId];
  const br = (alias: string) => (branchId ? `AND ${alias}.branch_id = $2::uuid` : '');
  if (branchId) params.push(branchId);

  const [membersRaw, subsRaw, payRaw, depRaw, fineRaw, promRaw, seatRaw, seatHistRaw, lockerRaw, shiftRaw, attRaw, expRaw, setRaw, enqRaw, staffRaw, staffAttRaw, staffPayRaw, compRaw, assetRaw, noticeRaw, holRaw, refundRaw, waiverRaw] = await Promise.all([
    ds.query(`SELECT b.name AS branch_name, b.code AS branch_code, m.member_code, m.name, m.phone, m.email, m.status::text, m.fee_status::text, m.join_date::text, m.expiry_date::text, m.total_paid_minor, m.due_fee_minor, m.currency, s.name AS primary_shift, (SELECT string_agg(sx.name, ' + ' ORDER BY sx.start_time) FROM public.admin_shifts sx WHERE sx.id = ANY(m.additional_shift_ids) AND sx.deleted_at IS NULL) AS extra_shifts, st.seat_code, lk.locker_code, m.address, m.dob::text, m.gender, m.guardian_name, m.parent_phone, m.remarks, m.photo_storage_key, m.documents FROM public.admin_members m LEFT JOIN public.branches b ON b.id = m.branch_id LEFT JOIN public.admin_shifts s ON s.id = m.shift_id LEFT JOIN public.admin_seats st ON st.id = m.seat_id LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL ${br('m')} ORDER BY m.member_code ASC, m.created_at ASC`, params),
    ds.query(`SELECT b.name AS branch_name, m.member_code, m.name AS member_name, p.name AS plan_name, s.name AS shift_name, sub.start_date::text, sub.end_date::text, sub.total_amount_minor, sub.paid_amount_minor, sub.due_amount_minor, sub.currency, sub.status FROM public.manager_member_subscriptions sub LEFT JOIN public.branches b ON b.id = sub.branch_id LEFT JOIN public.admin_members m ON m.id = sub.member_id LEFT JOIN public.admin_membership_plans p ON p.id = sub.plan_id LEFT JOIN public.admin_shifts s ON s.id = sub.shift_id WHERE sub.library_id = $1::uuid AND sub.deleted_at IS NULL ${br('sub')} ORDER BY sub.start_date DESC`, params),
    ds.query(`SELECT b.name AS branch_name, p.receipt_number, p.payment_date::text, m.member_code, m.name AS member_name, p.amount_minor, p.late_fee_minor, p.currency, p.mode::text, p.status::text, p.plan_name, p.shift_name, p.period_start::text, p.period_end::text, p.txn_id, p.received_by, p.remark FROM public.admin_payments p LEFT JOIN public.branches b ON b.id = p.branch_id LEFT JOIN public.admin_members m ON m.id = p.member_id WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL ${br('p')} ORDER BY p.payment_date DESC, p.receipt_number ASC`, params),
    ds.query(`SELECT b.name AS branch_name, m.member_code, m.name AS member_name, d.deposit_amount_minor, d.deduction_amount_minor, d.currency, d.seat_code, d.status::text, d.mode, d.collected_date::text, d.refunded_date::text, d.deduction_reason FROM public.admin_security_deposits d LEFT JOIN public.branches b ON b.id = d.branch_id LEFT JOIN public.admin_members m ON m.id = d.member_id WHERE d.library_id = $1::uuid AND d.deleted_at IS NULL ${br('d')} ORDER BY d.collected_date DESC`, params),
    ds.query(`SELECT b.name AS branch_name, m.member_code, m.name AS member_name, f.fine_type, f.amount_minor, f.waived_minor, f.paid_minor, f.currency, f.days_overdue, f.due_date::text, f.status::text, f.paid_at FROM public.manager_fines f LEFT JOIN public.branches b ON b.id = f.branch_id LEFT JOIN public.admin_members m ON m.id = f.member_id WHERE f.library_id = $1::uuid AND f.deleted_at IS NULL ${br('f')} ORDER BY f.created_at DESC`, params),
    ds.query(`SELECT b.name AS branch_name, m.member_code, m.name AS member_name, pp.promised_amount_minor, pp.currency, pp.expected_date::text, pp.times_changed, pp.status::text, pp.fulfilled_date::text, pp.notes FROM public.manager_payment_promises pp LEFT JOIN public.branches b ON b.id = pp.branch_id LEFT JOIN public.admin_members m ON m.id = pp.member_id WHERE pp.library_id = $1::uuid AND pp.deleted_at IS NULL ${br('pp')} ORDER BY pp.expected_date DESC`, params),
    ds.query(`SELECT b.name AS branch_name, s.seat_code, s.zone_label, s.status::text, s.socket_available, s.maintenance_note, s.last_maintenance_date::text, (SELECT string_agg(m.name || ' (' || m.member_code || ')', ', ') FROM public.admin_members m WHERE m.seat_id = s.id AND m.status = 'ACTIVE' AND m.deleted_at IS NULL) AS active_occupants FROM public.admin_seats s LEFT JOIN public.branches b ON b.id = s.branch_id WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL ${br('s')} ORDER BY s.seat_code ASC`, params),
    ds.query(`SELECT b.name AS branch_name, st.seat_code, m.member_code, m.name AS member_name, sh.name AS shift_name, h.occupied_from::text, h.occupied_till::text, h.duration_days, h.status, h.reason FROM public.manager_seat_allocation_history h LEFT JOIN public.branches b ON b.id = h.branch_id LEFT JOIN public.admin_seats st ON st.id = h.seat_id LEFT JOIN public.admin_members m ON m.id = h.member_id LEFT JOIN public.admin_shifts sh ON sh.id = h.shift_id WHERE h.library_id = $1::uuid AND h.deleted_at IS NULL ${br('h')} ORDER BY h.occupied_from DESC`, params),
    ds.query(`SELECT b.name AS branch_name, l.locker_code, l.status::text, l.key_number, l.seat_number, m.member_code, m.name AS member_name, l.allotted_date::text, l.expiry_date::text, l.monthly_rent_minor, l.lost_key_reported, l.lost_key_fine_minor FROM public.admin_lockers l LEFT JOIN public.branches b ON b.id = l.branch_id LEFT JOIN public.admin_members m ON m.id = l.allotted_member_id WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL ${br('l')} ORDER BY l.locker_code ASC`, params),
    ds.query(`SELECT b.name AS branch_name, s.name, s.start_time, s.end_time, s.capacity, s.monthly_price_minor, s.currency, s.active FROM public.admin_shifts s LEFT JOIN public.branches b ON b.id = s.branch_id WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL ${br('s')} ORDER BY s.start_time ASC, s.name ASC`, params),
    ds.query(`SELECT b.name AS branch_name, a.attendance_date::text, m.member_code, m.name AS member_name, s.name AS shift_name, st.seat_code, a.status::text, a.in_time, a.out_time, a.check_in_method, a.is_overstay FROM public.manager_member_attendances a LEFT JOIN public.branches b ON b.id = a.branch_id LEFT JOIN public.admin_members m ON m.id = a.member_id LEFT JOIN public.admin_shifts s ON s.id = a.shift_id LEFT JOIN public.admin_seats st ON st.id = a.seat_id WHERE a.library_id = $1::uuid AND a.deleted_at IS NULL ${br('a')} ORDER BY a.attendance_date DESC`, params),
    ds.query(`SELECT b.name AS branch_name, e.expense_date::text, e.category_name, e.description, e.vendor_name, e.voucher_no, e.mode, e.amount_minor, e.currency, e.status, e.notes FROM public.admin_expenses e LEFT JOIN public.branches b ON b.id = e.branch_id WHERE e.library_id = $1::uuid AND e.deleted_at IS NULL ${br('e')} ORDER BY e.expense_date DESC`, params),
    ds.query(`SELECT b.name AS branch_name, ds.settlement_date::text, ds.shift_name, ds.manager_name, ds.opening_cash_minor, ds.cash_collected_minor, ds.upi_collected_minor, ds.expenses_paid_minor, ds.expected_closing_cash_minor, ds.actual_handover_cash_minor, ds.difference_minor, ds.currency, ds.status FROM public.admin_daily_settlements ds LEFT JOIN public.branches b ON b.id = ds.branch_id WHERE ds.library_id = $1::uuid AND ds.deleted_at IS NULL ${br('ds')} ORDER BY ds.settlement_date DESC`, params),
    ds.query(`SELECT b.name AS branch_name, e.enquiry_date::text, e.name, e.phone, e.preferred_shift, e.source, e.handled_by, e.status::text, e.lost_reason, e.notes FROM public.admin_enquiries e LEFT JOIN public.branches b ON b.id = e.branch_id WHERE e.library_id = $1::uuid AND e.deleted_at IS NULL ${br('e')} ORDER BY e.enquiry_date DESC`, params),
    ds.query(`SELECT b.name AS branch_name, st.staff_code, st.name, st.role_label, st.phone, st.email, st.status::text, st.base_salary_minor, st.currency, st.joining_date::text, st.exit_date::text FROM public.admin_staff st LEFT JOIN public.branches b ON b.id = st.branch_id WHERE st.library_id = $1::uuid AND st.deleted_at IS NULL ${br('st')} ORDER BY st.name ASC`, params),
    ds.query(`SELECT b.name AS branch_name, sa.attendance_date::text, st.staff_code, st.name AS staff_name, sa.shift_name, sa.status::text, sa.check_in_at, sa.check_out_at, sa.total_hours, sa.regularization_note FROM public.admin_staff_attendance sa LEFT JOIN public.branches b ON b.id = sa.branch_id LEFT JOIN public.admin_staff st ON st.id = sa.staff_id WHERE sa.library_id = $1::uuid AND sa.deleted_at IS NULL ${br('sa')} ORDER BY sa.attendance_date DESC`, params),
    ds.query(`SELECT b.name AS branch_name, sp.payroll_month, st.staff_code, st.name AS staff_name, sp.gross_amount_minor, sp.allowances_minor, sp.deductions_minor, sp.net_amount_minor, sp.currency, sp.status::text, sp.payment_method, sp.disbursed_at FROM public.admin_staff_payrolls sp LEFT JOIN public.branches b ON b.id = sp.branch_id LEFT JOIN public.admin_staff st ON st.id = sp.staff_id WHERE sp.library_id = $1::uuid AND sp.deleted_at IS NULL ${br('sp')} ORDER BY sp.payroll_month DESC`, params),
    ds.query(`SELECT b.name AS branch_name, c.created_at, c.student_name, c.student_phone, c.seat_number, c.category, c.priority::text, c.subject, c.description, c.status::text, c.resolved_date::text, c.resolved_note FROM public.admin_complaints c LEFT JOIN public.branches b ON b.id = c.branch_id WHERE c.library_id = $1::uuid AND c.deleted_at IS NULL ${br('c')} ORDER BY c.created_at DESC`, params),
    ds.query(`SELECT b.name AS branch_name, a.asset_code, a.name, a.category, a.location_within_branch, a.purchase_date::text, a.purchase_cost_minor, a.current_book_value_minor, a.currency, a.vendor_name, a.status::text, a.serial_number, a.notes FROM public.admin_assets a LEFT JOIN public.branches b ON b.id = a.branch_id WHERE a.library_id = $1::uuid AND a.deleted_at IS NULL ${br('a')} ORDER BY a.asset_code ASC`, params),
    ds.query(`SELECT b.name AS branch_name, n.title, n.message, n.priority::text, n.status::text, n.valid_till::text, n.published_at FROM public.admin_notices n LEFT JOIN public.branches b ON b.id = n.branch_id WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL ${br('n')} ORDER BY n.created_at DESC`, params),
    ds.query(`SELECT b.name AS branch_name, h.holiday_date::text, h.name, h.holiday_type, h.is_active FROM public.admin_holidays h LEFT JOIN public.branches b ON b.id = h.branch_id WHERE h.library_id = $1::uuid AND h.deleted_at IS NULL ${br('h')} ORDER BY h.holiday_date DESC`, params),
    ds.query(`SELECT b.name AS branch_name, r.receipt_number, m.member_code, m.name AS member_name, r.exit_date::text, r.deposit_held_minor, r.deduction_amount_minor, r.refund_amount_minor, r.currency, r.payment_method, r.status::text, r.processed_date::text, r.reason FROM public.admin_refunds r LEFT JOIN public.branches b ON b.id = r.branch_id LEFT JOIN public.admin_members m ON m.id = r.member_id WHERE r.library_id = $1::uuid AND r.deleted_at IS NULL ${br('r')} ORDER BY r.created_at DESC`, params),
    ds.query(`SELECT b.name AS branch_name, w.receipt_number, m.member_code, m.name AS member_name, w.category, w.amount_minor, w.currency, w.reason, w.status, w.granted_at FROM public.admin_member_waivers w LEFT JOIN public.branches b ON b.id = w.branch_id LEFT JOIN public.admin_members m ON m.id = w.member_id WHERE w.library_id = $1::uuid AND w.deleted_at IS NULL ${br('w')} ORDER BY w.granted_at DESC`, params),
  ]) as Array<Array<Record<string, unknown>>>;

  const mediaRefs: ExitMediaRef[] = [];
  let activeCount = 0; let expiredCount = 0; let totalPaidMinor = 0n; let totalDueMinor = 0n;
  const membersSheet = membersRaw.map((m) => {
    if (String(m.status) === 'ACTIVE') activeCount += 1;
    else if (String(m.status) === 'EXPIRED') expiredCount += 1;
    totalPaidMinor += BigInt(String(m.total_paid_minor ?? 0));
    totalDueMinor += BigInt(String(m.due_fee_minor ?? 0));
    const code = safeFilePart(String(m.member_code ?? ''), 'member');
    const brCode = safeFilePart(String(m.branch_code ?? ''), 'branch');
    let photoPath = '';
    if (m.photo_storage_key) {
      const key = String(m.photo_storage_key);
      photoPath = `media/${brCode}/photos/${code}${/\.[a-z0-9]{2,5}$/i.exec(key)?.[0] ?? '.jpg'}`;
      if (includeMedia) mediaRefs.push({ branchCode: brCode, folder: 'photos', storageKey: key, archiveName: photoPath });
    }
    const docPaths: string[] = [];
    if (Array.isArray(m.documents)) {
      m.documents.forEach((doc, idx) => {
        const key = doc && typeof doc === 'object' ? String((doc as { storageKey?: unknown; storage_key?: unknown }).storageKey ?? (doc as { storage_key?: unknown }).storage_key ?? '') : '';
        if (!key) return;
        const archiveName = `media/${brCode}/documents/${code}_doc${idx + 1}${/\.[a-z0-9]{2,5}$/i.exec(key)?.[0] ?? '.bin'}`;
        docPaths.push(archiveName);
        if (includeMedia) mediaRefs.push({ branchCode: brCode, folder: 'documents', storageKey: key, archiveName });
      });
    }
    return {
      Branch: m.branch_name ?? '', Member_Code: m.member_code ?? '', Name: m.name ?? '', Phone: m.phone ?? '', Email: m.email ?? '',
      Status: m.status ?? '', Fee_Status: m.fee_status ?? '', Join_Date: fmtDate(m.join_date), Expiry_Date: fmtDate(m.expiry_date),
      Shifts: [m.primary_shift, m.extra_shifts].filter(Boolean).join(' + '), Seat: m.seat_code ?? '', Locker: m.locker_code ?? '',
      Total_Paid: toRupees(m.total_paid_minor), Due_Amount: toRupees(m.due_fee_minor), Currency: m.currency ?? 'INR',
      Address: m.address ?? '', DOB: fmtDate(m.dob), Gender: m.gender ?? '', Guardian: m.guardian_name ?? '', Parent_Phone: m.parent_phone ?? '',
      Photo_File: photoPath, Documents: docPaths.join('; '), Remarks: m.remarks ?? '',
    };
  });

  const paySumMinor = payRaw.reduce((a, p) => a + BigInt(String(p.amount_minor ?? 0)), 0n);
  const depHeldMinor = depRaw.filter((d) => String(d.status).toUpperCase() === 'HELD').reduce((a, d) => a + BigInt(String(d.deposit_amount_minor ?? 0)), 0n);
  const sheets: ExitSheetData[] = [
    { name: '02_Members', rows: membersSheet },
    { name: '03_Subscriptions', rows: subsRaw.map((r) => ({ Branch: r.branch_name ?? '', Member_Code: r.member_code ?? '', Member_Name: r.member_name ?? '', Plan: r.plan_name ?? '', Shift: r.shift_name ?? '', Start_Date: fmtDate(r.start_date), End_Date: fmtDate(r.end_date), Total_Amount: toRupees(r.total_amount_minor), Paid_Amount: toRupees(r.paid_amount_minor), Due_Amount: toRupees(r.due_amount_minor), Currency: r.currency ?? 'INR', Status: r.status ?? '' })) },
    { name: '04_Payments', rows: payRaw.map((r) => ({ Branch: r.branch_name ?? '', Receipt_No: r.receipt_number ?? '', Date: fmtDate(r.payment_date), Member_Code: r.member_code ?? '', Member_Name: r.member_name ?? '', Amount: toRupees(r.amount_minor), Late_Fee: toRupees(r.late_fee_minor), Currency: r.currency ?? 'INR', Mode: r.mode ?? '', Status: r.status ?? '', Plan: r.plan_name ?? '', Shift: r.shift_name ?? '', Period_Start: fmtDate(r.period_start), Period_End: fmtDate(r.period_end), Txn_ID: r.txn_id ?? '', Received_By: r.received_by ?? '', Remark: r.remark ?? '' })) },
    { name: '05_Deposits_Fines', rows: [
      ...depRaw.map((r) => ({ Record_Type: 'SECURITY_DEPOSIT', Branch: r.branch_name ?? '', Member_Code: r.member_code ?? '', Member_Name: r.member_name ?? '', Amount: toRupees(r.deposit_amount_minor), Deduction_Or_Paid: toRupees(r.deduction_amount_minor), Currency: r.currency ?? 'INR', Status: r.status ?? '', Date: fmtDate(r.collected_date), End_Date: fmtDate(r.refunded_date), Detail: r.deduction_reason ?? r.seat_code ?? '' })),
      ...fineRaw.map((r) => ({ Record_Type: 'FINE', Branch: r.branch_name ?? '', Member_Code: r.member_code ?? '', Member_Name: r.member_name ?? '', Amount: toRupees(r.amount_minor), Deduction_Or_Paid: toRupees(r.paid_minor), Currency: r.currency ?? 'INR', Status: r.status ?? '', Date: fmtDate(r.due_date), End_Date: fmtIst(r.paid_at), Detail: `${r.fine_type ?? ''} (waived ${toRupees(r.waived_minor)})` })),
      ...refundRaw.map((r) => ({ Record_Type: 'REFUND', Branch: r.branch_name ?? '', Member_Code: r.member_code ?? '', Member_Name: r.member_name ?? '', Amount: toRupees(r.refund_amount_minor), Deduction_Or_Paid: toRupees(r.deduction_amount_minor), Currency: r.currency ?? 'INR', Status: r.status ?? '', Date: fmtDate(r.exit_date), End_Date: fmtDate(r.processed_date), Detail: `${r.receipt_number ?? ''} ${r.reason ?? ''}`.trim() })),
      ...waiverRaw.map((r) => ({ Record_Type: 'WAIVER', Branch: r.branch_name ?? '', Member_Code: r.member_code ?? '', Member_Name: r.member_name ?? '', Amount: toRupees(r.amount_minor), Deduction_Or_Paid: '0.00', Currency: r.currency ?? 'INR', Status: r.status ?? '', Date: fmtIst(r.granted_at), End_Date: '', Detail: `${r.category ?? ''} ${r.reason ?? ''}`.trim() })),
    ] },
    { name: '06_Payment_Promises', rows: promRaw.map((r) => ({ Branch: r.branch_name ?? '', Member_Code: r.member_code ?? '', Member_Name: r.member_name ?? '', Promised_Amount: toRupees(r.promised_amount_minor), Currency: r.currency ?? 'INR', Expected_Date: fmtDate(r.expected_date), Times_Changed: r.times_changed ?? 0, Status: r.status ?? '', Fulfilled_Date: fmtDate(r.fulfilled_date), Notes: r.notes ?? '' })) },
    { name: '07_Seats', rows: seatRaw.map((r) => ({ Branch: r.branch_name ?? '', Seat_Code: r.seat_code ?? '', Zone: r.zone_label ?? '', Status: r.status ?? '', Socket: r.socket_available ? 'YES' : 'NO', Active_Occupants: r.active_occupants ?? '', Maintenance_Note: r.maintenance_note ?? '', Last_Maintenance: fmtDate(r.last_maintenance_date) })) },
    { name: '07b_Seat_History', rows: seatHistRaw.map((r) => ({ Branch: r.branch_name ?? '', Seat_Code: r.seat_code ?? '', Member_Code: r.member_code ?? '', Member_Name: r.member_name ?? '', Shift: r.shift_name ?? '', From: fmtDate(r.occupied_from), Till: fmtDate(r.occupied_till), Days: r.duration_days ?? '', Status: r.status ?? '', Reason: r.reason ?? '' })) },
    { name: '08_Lockers', rows: lockerRaw.map((r) => ({ Branch: r.branch_name ?? '', Locker_Code: r.locker_code ?? '', Status: r.status ?? '', Key_No: r.key_number ?? '', Seat_No: r.seat_number ?? '', Member_Code: r.member_code ?? '', Member_Name: r.member_name ?? '', Allotted_Date: fmtDate(r.allotted_date), Expiry_Date: fmtDate(r.expiry_date), Monthly_Rent: toRupees(r.monthly_rent_minor), Lost_Key: r.lost_key_reported ? 'YES' : 'NO', Lost_Key_Fine: toRupees(r.lost_key_fine_minor) })) },
    { name: '09_Shifts', rows: shiftRaw.map((r) => ({ Branch: r.branch_name ?? '', Shift_Name: r.name ?? '', Start_Time: r.start_time ?? '', End_Time: r.end_time ?? '', Capacity: r.capacity ?? 0, Monthly_Price: toRupees(r.monthly_price_minor), Currency: r.currency ?? 'INR', Active: r.active ? 'YES' : 'NO' })) },
    { name: '10_Attendance', rows: attRaw.map((r) => ({ Branch: r.branch_name ?? '', Date: fmtDate(r.attendance_date), Member_Code: r.member_code ?? '', Member_Name: r.member_name ?? '', Shift: r.shift_name ?? '', Seat: r.seat_code ?? '', Status: r.status ?? '', Check_In_IST: fmtIst(r.in_time), Check_Out_IST: fmtIst(r.out_time), Method: r.check_in_method ?? '', Overstay: r.is_overstay ? 'YES' : 'NO' })) },
    { name: '11_Expenses_Close', rows: [
      ...expRaw.map((r) => ({ Record_Type: 'EXPENSE', Branch: r.branch_name ?? '', Date: fmtDate(r.expense_date), Category: r.category_name ?? '', Description: r.description ?? '', Vendor: r.vendor_name ?? '', Voucher_No: r.voucher_no ?? '', Mode: r.mode ?? '', Amount: toRupees(r.amount_minor), Currency: r.currency ?? 'INR', Status: r.status ?? '', Notes: r.notes ?? '' })),
      ...setRaw.map((r) => ({ Record_Type: 'DAILY_SETTLEMENT', Branch: r.branch_name ?? '', Date: fmtDate(r.settlement_date), Category: r.shift_name ?? 'CLOSE', Description: `Mgr: ${r.manager_name ?? ''} | Open ${toRupees(r.opening_cash_minor)} | Cash ${toRupees(r.cash_collected_minor)} | UPI ${toRupees(r.upi_collected_minor)} | Exp ${toRupees(r.expenses_paid_minor)}`, Vendor: '', Voucher_No: '', Mode: 'MIXED', Amount: toRupees(r.actual_handover_cash_minor), Currency: r.currency ?? 'INR', Status: r.status ?? '', Notes: `Expected ${toRupees(r.expected_closing_cash_minor)} | Diff ${toRupees(r.difference_minor)}` })),
    ] },
    { name: '12_Enquiries', rows: enqRaw.map((r) => ({ Branch: r.branch_name ?? '', Date: fmtDate(r.enquiry_date), Name: r.name ?? '', Phone: r.phone ?? '', Preferred_Shift: r.preferred_shift ?? '', Source: r.source ?? '', Handled_By: r.handled_by ?? '', Status: r.status ?? '', Lost_Reason: r.lost_reason ?? '', Notes: r.notes ?? '' })) },
    { name: '13_Staff_Payroll', rows: [
      ...staffRaw.map((r) => ({ Record_Type: 'STAFF', Branch: r.branch_name ?? '', Code: r.staff_code ?? '', Name: r.name ?? '', Role: r.role_label ?? '', Phone: r.phone ?? '', Email: r.email ?? '', Date_Or_Month: fmtDate(r.joining_date), Amount: toRupees(r.base_salary_minor), Currency: r.currency ?? 'INR', Status: r.status ?? '', Detail: `Exit: ${fmtDate(r.exit_date)}` })),
      ...staffAttRaw.map((r) => ({ Record_Type: 'ATTENDANCE', Branch: r.branch_name ?? '', Code: r.staff_code ?? '', Name: r.staff_name ?? '', Role: r.shift_name ?? '', Phone: '', Email: '', Date_Or_Month: fmtDate(r.attendance_date), Amount: String(r.total_hours ?? ''), Currency: '', Status: r.status ?? '', Detail: `${fmtIst(r.check_in_at)} - ${fmtIst(r.check_out_at)} ${r.regularization_note ?? ''}`.trim() })),
      ...staffPayRaw.map((r) => ({ Record_Type: 'PAYROLL', Branch: r.branch_name ?? '', Code: r.staff_code ?? '', Name: r.staff_name ?? '', Role: r.payment_method ?? '', Phone: '', Email: '', Date_Or_Month: String(r.payroll_month ?? ''), Amount: toRupees(r.net_amount_minor), Currency: r.currency ?? 'INR', Status: r.status ?? '', Detail: `Gross ${toRupees(r.gross_amount_minor)} | Allow ${toRupees(r.allowances_minor)} | Ded ${toRupees(r.deductions_minor)}` })),
    ] },
    { name: '14_Complaints_Assets', rows: [
      ...compRaw.map((r) => ({ Record_Type: 'COMPLAINT', Branch: r.branch_name ?? '', Date: fmtIst(r.created_at), Code_Or_Seat: r.seat_number ?? '', Title: r.subject ?? '', Category: r.category ?? '', Priority: r.priority ?? '', Status: r.status ?? '', Detail: `${r.student_name ?? ''} | ${r.description ?? ''} | ${r.resolved_note ?? ''}`.trim() })),
      ...assetRaw.map((r) => ({ Record_Type: 'ASSET', Branch: r.branch_name ?? '', Date: fmtDate(r.purchase_date), Code_Or_Seat: r.asset_code ?? '', Title: r.name ?? '', Category: r.category ?? '', Priority: r.location_within_branch ?? '', Status: r.status ?? '', Detail: `Cost ${toRupees(r.purchase_cost_minor)} | Book ${toRupees(r.current_book_value_minor)} | ${r.vendor_name ?? ''}`.trim() })),
      ...noticeRaw.map((r) => ({ Record_Type: 'NOTICE', Branch: r.branch_name ?? '', Date: fmtIst(r.published_at), Code_Or_Seat: '', Title: r.title ?? '', Category: 'NOTICE', Priority: r.priority ?? '', Status: r.status ?? '', Detail: String(r.message ?? '') })),
      ...holRaw.map((r) => ({ Record_Type: 'HOLIDAY', Branch: r.branch_name ?? '', Date: fmtDate(r.holiday_date), Code_Or_Seat: '', Title: r.name ?? '', Category: r.holiday_type ?? '', Priority: '', Status: r.is_active ? 'ACTIVE' : 'INACTIVE', Detail: '' })),
    ] },
  ];
  return {
    sheets, mediaRefs,
    kpis: {
      Active_Members: activeCount, Expired_Members: expiredCount, Total_Members: membersSheet.length,
      Member_Total_Paid: toRupees(totalPaidMinor), Member_Pending_Dues: toRupees(totalDueMinor),
      Payments_Count: payRaw.length, Payments_Sum: toRupees(paySumMinor), Deposits_Held: toRupees(depHeldMinor),
      Occupied_Seats: `${seatRaw.filter((s) => String(s.status) === 'OCCUPIED').length} / ${seatRaw.length}`,
      Occupied_Lockers: `${lockerRaw.filter((l) => String(l.status) === 'OCCUPIED').length} / ${lockerRaw.length}`,
      Shifts_Count: shiftRaw.length, Attendance_Rows: attRaw.length, Expenses_Rows: expRaw.length, Enquiries_Rows: enqRaw.length, Staff_Rows: staffRaw.length,
    },
  };
}

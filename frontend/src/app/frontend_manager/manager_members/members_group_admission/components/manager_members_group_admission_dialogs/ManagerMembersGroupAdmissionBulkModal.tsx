'use client';
import type { GroupAdmissionOptionsPayload } from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import {
  ManagerMembersGroupAdmissionBulkMetaBar,
  type BulkBatchMetaState,
} from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_dialogs/ManagerMembersGroupAdmissionBulkMetaBar';
import type { GroupBatchSubmitMeta } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionPayloadBuilder';
import type { GroupStudentEntry as ManualGroupStudentEntry } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal';
import { parseManagerGroupAdmissionCsv } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionCsv';
import { Armchair, CheckCircle2, FileSpreadsheet, Upload, Users, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const maskPreviewPhone = (raw: string) => { const d = raw.replace(/\D/g, ''); return d.length >= 5 ? `${d.slice(0, 2)}••• ••${d.slice(-3)}` : '••••'; };
const maskPreviewEmail = (raw: string) => { const [u, dom] = raw.split('@'); return u && dom ? `${u.slice(0, 2)}•••@${dom}` : '•••'; };
import { toast } from '@/lib/toast';

interface BulkParsedCsvRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  plan: string;
  shift: string;
  seat?: string;
}

const MAX_CSV_BYTES = 2 * 1024 * 1024;
const MAX_CSV_ROWS = 100;

interface ManagerMembersGroupAdmissionBulkModalProps {
  isOpen: boolean;
  onClose: () => void;
  recentGroupsCount?: number;
  admissionOptions?: GroupAdmissionOptionsPayload | null;
  onConfirmBatch: (batchName: string, students: ManualGroupStudentEntry[], meta?: GroupBatchSubmitMeta) => Promise<boolean> | boolean | void;
}

export function ManagerMembersGroupAdmissionBulkModal({
  isOpen,
  onClose,
  admissionOptions,
  onConfirmBatch,
}: ManagerMembersGroupAdmissionBulkModalProps) {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<BulkParsedCsvRow[]>([]);
  const [batchName, setBatchName] = useState('');
  const [bulkMeta, setBulkMeta] = useState<BulkBatchMetaState>({ coordinatorName: '', coordinatorPhone: '', planName: '', paymentMode: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      openerRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCsvFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const hasDangerousDoubleExt = /\.(php|phtml|exe|sh|bat|cmd|ps1|js|mjs|vbs|dll|scr)\./i.test(lowerName);
    if (!lowerName.endsWith('.csv') || hasDangerousDoubleExt) {
      toast.error('Only safe .csv files are supported. Please select a valid CSV file.', { id: 'group-bulk-invalid-ext' });
      event.target.value = '';
      return;
    }
    if (file.size === 0) {
      toast.error('Selected CSV file is empty (0 bytes).', { id: 'group-bulk-empty-file' });
      event.target.value = '';
      return;
    }
    if (file.size > MAX_CSV_BYTES) {
      toast.error('CSV file exceeds maximum allowed size of 2 MB.', { id: 'group-bulk-max-size' });
      event.target.value = '';
      return;
    }

    setUploadedFile(file);
    if (!batchName) setBatchName(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ').slice(0, 80));

    const liveFreeSeats = (admissionOptions?.availableSeats ?? admissionOptions?.seats ?? [])
      .filter((s) => !s.status || s.status === 'FREE')
      .map((s) => s.seatCode || s.seat_code || '')
      .filter(Boolean);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target?.result ?? '');
      const matrix = parseManagerGroupAdmissionCsv(text);
      const startIndex = matrix[0]?.[0]?.toLowerCase().includes('name') ? 1 : 0;
      const dataRows = matrix.slice(startIndex);
      if (dataRows.length > MAX_CSV_ROWS) {
        toast.error(`CSV exceeds maximum limit of ${MAX_CSV_ROWS} members per batch.`, { id: 'group-bulk-max-rows' });
        setParsedRows([]);
        return;
      }
      const rows: BulkParsedCsvRow[] = [];
      for (let i = 0; i < dataRows.length; i += 1) {
        const parts = dataRows[i] ?? [];
        if (parts[0]) {
          // OPS-06: Take trailing 10 digits so country-prefixed numbers like +919876543210 parse cleanly.
          const cleanPhone = (parts[1] || '').replace(/\D/g, '').slice(-10);
          rows.push({
            id: `csv-${i + 1}`,
            name: parts[0].slice(0, 120),
            phone: cleanPhone,
            email: (parts[2] || '').slice(0, 254),
            plan: parts[3] || '',
            shift: parts[4] || '',
            seat: liveFreeSeats[rows.length] ?? '',
          });
        }
      }
      setParsedRows(rows);
    };
    reader.readAsText(file);
  };

  const confirmBulkUpload = async () => {
    if (isSubmitting) return;
    if (parsedRows.length === 0) {
      toast.error('Please select a valid CSV file with student records.', { id: 'group-bulk-empty' });
      return;
    }

    const invalidNameRows = parsedRows.filter((r) => !r.name || r.name.trim().length < 2);
    if (invalidNameRows.length > 0) {
      toast.error(`${invalidNameRows.length} student row(s) have missing or invalid names (min 2 letters).`, { id: 'group-bulk-bad-name' });
      return;
    }

    const invalidPhoneRows = parsedRows.filter((r) => r.phone.length !== 10 || !/^[6-9]\d{9}$/.test(r.phone));
    if (invalidPhoneRows.length > 0) {
      toast.error(`${invalidPhoneRows.length} student row(s) have invalid or non-10-digit mobile numbers (must start with 6-9).`, { id: 'group-bulk-bad-phone' });
      return;
    }

    const phoneSet = new Set<string>();
    for (const r of parsedRows) {
      if (phoneSet.has(r.phone)) {
        toast.error(`Duplicate mobile number detected in CSV: ${r.phone}`, { id: 'group-bulk-dup-phone' });
        return;
      }
      phoneSet.add(r.phone);
    }

    const invalidEmailRows = parsedRows.filter(
      (r) => r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)
    );
    if (invalidEmailRows.length > 0) {
      toast.error(`${invalidEmailRows.length} student row(s) have invalid email format.`, { id: 'group-bulk-bad-email' });
      return;
    }
    if (bulkMeta.coordinatorName.trim().length < 2 || bulkMeta.coordinatorPhone.length !== 10) {
      toast.error('Please enter coordinator name and a valid 10-digit coordinator phone.', { id: 'group-bulk-bad-coord' });
      return;
    }
    if (!bulkMeta.planName || !bulkMeta.paymentMode) {
      toast.error('Please select both membership plan and payment mode before importing.', { id: 'group-bulk-bad-meta' });
      return;
    }
    if (parsedRows.some((r) => !r.shift.trim())) {
      toast.error('Every CSV row must specify a valid Shift name.', { id: 'group-bulk-bad-shift' });
      return;
    }

    const confirmedBatchName = batchName.trim() || 'Bulk Uploaded Batch';
    const mappedStudents: ManualGroupStudentEntry[] = parsedRows.map((row) => ({
      id: row.id, name: row.name, phone: row.phone, email: row.email, gender: 'Other',
      guardianPhone: '', preparationFor: '', plan: row.plan || bulkMeta.planName, shift: row.shift, seatPreference: row.seat || '',
    }));
    setIsSubmitting(true);
    try {
      const ok = await onConfirmBatch(confirmedBatchName, mappedStudents, {
        coordinatorName: bulkMeta.coordinatorName.trim(), coordinatorPhone: bulkMeta.coordinatorPhone,
        planName: bulkMeta.planName, paymentMode: bulkMeta.paymentMode,
      });
      if (ok === false) return;
      setUploadedFile(null); setParsedRows([]); setBatchName('');
      setBulkMeta({ coordinatorName: '', coordinatorPhone: '', planName: '', paymentMode: '' });
      onClose();
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-2 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="bulk-upload-title">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-overlay p-4 sm:p-6 shadow-dialog space-y-4 sm:space-y-5 max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
          <h2 id="bulk-upload-title" className="text-lg sm:text-xl font-bold text-primary-text flex items-center gap-2">
            <FileSpreadsheet size={20} className="text-primary-text shrink-0" /> Bulk Group CSV Import
          </h2>
          <button type="button" onClick={onClose} aria-label="Close modal" className="min-h-11 min-w-11 flex items-center justify-center text-text-secondary hover:text-primary-text p-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <X size={20} />
          </button>
        </div>

        <div>
          <label className="mgr-label text-xs" htmlFor="bulk-batch-name">
            Batch / Group Name
          </label>
          <div className="mgr-input-icon-wrap">
            <Users size={15} className="mgr-input-icon text-primary-text" />
            <input name="bulk_batch_name"
              id="bulk-batch-name"
              type="text"
              maxLength={80}
              className="mgr-input mgr-input-with-icon text-xs"
              placeholder="e.g. UPSC Morning Batch A"
              value={batchName}
              onChange={(e) => setBatchName(e.target.value.slice(0, 80))}
            />
          </div>
        </div>

        <ManagerMembersGroupAdmissionBulkMetaBar
          meta={bulkMeta}
          admissionOptions={admissionOptions}
          onChange={(patch) => setBulkMeta((prev) => ({ ...prev, ...patch }))}
        />

        <div className="border-2 border-dashed border-border rounded-xl p-4 sm:p-6 text-center bg-floating">
          <input name="group_csv_file" type="file" accept=".csv" id="group-csv-file" className="sr-only" onChange={handleCsvFileUpload} />
          <label htmlFor="group-csv-file" className="cursor-pointer flex flex-col items-center gap-2">
            <Upload size={30} className="text-primary-text" />
            <span className="text-sm font-semibold text-primary-text">
              {uploadedFile ? uploadedFile.name : 'Click to select CSV file from your computer'}
            </span>
            <span className="text-xs text-text-secondary">Columns: Name, Phone (10 digits), Email, Plan, Shift</span>
          </label>
        </div>

        {parsedRows.length > 0 && (
          <div className="space-y-2 flex-1 min-h-0 flex flex-col">
            <p className="text-xs font-bold uppercase text-text-secondary shrink-0">
              Preview: {parsedRows.length} Students Parsed
            </p>
            <div className="w-full max-h-48 overflow-y-auto overflow-x-auto border border-border rounded-lg text-xs">
              <table className="w-full text-left min-w-[460px]">
                <thead className="bg-surface-highlight border-b border-border font-semibold sticky top-0 whitespace-nowrap">
                  <tr>
                    <th className="p-2">Name</th>
                    <th className="p-2">Phone</th>
                    <th className="p-2">Email</th>
                    <th className="p-2">Plan</th>
                    <th className="p-2">Shift</th>
                    <th className="p-2">Assigned Adjacent Seat</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.slice(0, 10).map((row) => (
                    <tr key={`${row.id}-${row.phone || row.name}`} className="border-b border-border last:border-0">
                      <td className="p-2 font-medium">{row.name}</td>
                      <td className="p-2 font-mono">{row.phone ? maskPreviewPhone(row.phone) : '—'}</td>
                      <td className="p-2">{row.email ? maskPreviewEmail(row.email) : '—'}</td>
                      <td className="p-2">{row.plan || bulkMeta.planName || '—'}</td>
                      <td className="p-2">{row.shift}</td>
                      <td className="p-2 font-mono text-primary-text font-bold flex items-center gap-1.5">
                        <Armchair size={13} className="text-primary-text" />
                        <span>{row.seat || 'Auto-assign'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-3 border-t border-border shrink-0">
          <button type="button" onClick={onClose} className="mgr-btn-ghost min-h-11 text-xs py-2 px-3">
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmBulkUpload}
            disabled={parsedRows.length === 0 || isSubmitting}
            className="mgr-btn-primary min-h-11 flex items-center justify-center gap-2 text-xs py-2 px-3 disabled:opacity-50"
          >
            <CheckCircle2 size={16} /> Confirm & Import {parsedRows.length > 0 ? `(${parsedRows.length})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}


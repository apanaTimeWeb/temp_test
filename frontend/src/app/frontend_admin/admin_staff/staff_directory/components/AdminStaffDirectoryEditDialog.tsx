'use client';

// RESPONSIBILITY: Edit modal for existing staff profile, salary (minor units), and masked bank details via PATCH /api/v1/admin/staff_users/:id.
import { AdminStaffDirectoryAvatar } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryAvatar';
import { ADMIN_STAFF_CURRENCY_OPTIONS, ADMIN_STAFF_ROLE_OPTIONS } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryEmploymentFields';
import type { AdminStaffDirectoryManager } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface AdminStaffDirectoryEditPayload {
  name: string;
  phone: string;
  roleLabel?: string;
  baseSalaryMinor?: string;
  currency?: string;
  bankDetails?: { bankName?: string; accountNoMasked?: string; ifsc?: string; upiId?: string };
}

interface AdminStaffDirectoryEditDialogProps {
  manager: AdminStaffDirectoryManager | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (managerId: string, payload: AdminStaffDirectoryEditPayload) => Promise<boolean>;
  onUploadPhoto?: (staffId: string, file: File) => Promise<boolean>;
}

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const SALARY_RE = /^\d{1,18}$/;
const ACCOUNT_MASKED_RE = /^(?:[X*]{2,28}[A-Za-z0-9]{2,6}|[A-Za-z0-9]{1,4})$/;
const UPI_RE = /^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,32}$/;
const PRIVILEGED_ROLE_RE = /^(super\s*admin|admin|library\s*owner|owner|platform\s*admin)$/i;

export function AdminStaffDirectoryEditDialog({
  manager,
  isSaving,
  onClose,
  onSave,
  onUploadPhoto,
}: AdminStaffDirectoryEditDialogProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [roleLabel, setRoleLabel] = useState('');
  const [salaryRupees, setSalaryRupees] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [bankName, setBankName] = useState('');
  const [accountNoMasked, setAccountNoMasked] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [upiId, setUpiId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!manager) return;
    setName(manager.name ?? '');
    setPhone(manager.phone ?? '');
    setRoleLabel(manager.role ?? '');
    const minorNum = Number(manager.baseSalaryMinor ?? '');
    setSalaryRupees(manager.baseSalaryMinor && Number.isFinite(minorNum) && minorNum > 0 ? String(minorNum / 100) : '');
    setCurrency(manager.currency?.toUpperCase() || 'INR');
    setPreviewPhotoUrl(null);
    setPhotoError(null);
    setBankName(manager.bankDetails?.bankName ?? '');
    setAccountNoMasked(manager.bankDetails?.accountNoMasked ?? '');
    setIfsc(manager.bankDetails?.ifsc ?? '');
    setUpiId(manager.bankDetails?.upiId ?? '');
    setError(null);
  }, [manager]);

  useEffect(() => () => {
    if (previewPhotoUrl) URL.revokeObjectURL(previewPhotoUrl);
  }, [previewPhotoUrl]);

  if (!manager) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanRole = roleLabel.trim();
    const cleanRupees = salaryRupees.trim();
    const cleanSalary = cleanRupees && Number.isFinite(Number(cleanRupees)) && Number(cleanRupees) >= 0 ? String(Math.round(Number(cleanRupees) * 100)) : '';
    const cleanBankName = bankName.trim();
    const cleanAccount = accountNoMasked.trim();
    const cleanIfsc = ifsc.trim().toUpperCase();
    const cleanUpi = upiId.trim();

    if (!cleanName || cleanName.length > 120) {
      setError('Enter a valid name (1 to 120 characters).');
      return;
    }
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (phoneDigits.length < 8 || phoneDigits.length > 15 || cleanPhone.length > 32) {
      setError('Enter a valid phone number (8 to 15 digits).');
      return;
    }
    if (cleanRole && PRIVILEGED_ROLE_RE.test(cleanRole)) {
      setError('Role label cannot grant Admin or Owner privileges.');
      return;
    }
    if (cleanRupees && (!Number.isFinite(Number(cleanRupees)) || Number(cleanRupees) < 0 || !SALARY_RE.test(cleanSalary))) {
      setError('Enter a valid salary amount in major currency (e.g. 25000).');
      return;
    }
    if (cleanAccount && !ACCOUNT_MASKED_RE.test(cleanAccount)) {
      setError('Enter a masked account number (e.g. XXXX1234).');
      return;
    }
    if (cleanIfsc && !IFSC_RE.test(cleanIfsc)) {
      setError('Enter a valid 11-character IFSC code (e.g. HDFC0001234).');
      return;
    }
    if (cleanUpi && !UPI_RE.test(cleanUpi)) {
      setError('Enter a valid UPI ID (e.g. name@bank).');
      return;
    }

    setError(null);
    const hadUpi = Boolean(manager.bankDetails?.upiId?.trim());
    const bankDetails = {
      ...(cleanBankName ? { bankName: cleanBankName } : {}),
      ...(cleanAccount ? { accountNoMasked: cleanAccount } : {}),
      ...(cleanIfsc ? { ifsc: cleanIfsc } : {}),
      ...(cleanUpi ? { upiId: cleanUpi } : hadUpi ? { upiId: '' } : {}),
    };
    const ok = await onSave(manager.id, {
      name: cleanName,
      phone: cleanPhone,
      ...(cleanRole ? { roleLabel: cleanRole } : {}),
      ...(cleanSalary ? { baseSalaryMinor: cleanSalary } : {}),
      ...(currency ? { currency } : {}),
      ...(Object.keys(bankDetails).length > 0 ? { bankDetails } : {}),
    });
    if (ok) onClose();
  };

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isSaving) onClose(); }}>
      <DialogContent className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog">
        <DialogTitle className="flex items-center gap-2 text-lg font-bold text-text-primary">
          <Pencil size={18} className="text-primary-text" aria-hidden="true" />
          Edit Staff Profile — {manager.name}
        </DialogTitle>
        <DialogDescription className="mt-1 text-xs text-text-secondary">
          Update staff name, phone, designation, monthly base salary (auto-converted to minor units), photo, and masked bank details.
        </DialogDescription>

        <form onSubmit={(e) => { void handleSubmit(e); }} noValidate className="mt-4 space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-name" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Full Name *</label>
              <input id="admin-staff-edit-name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-phone" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Phone *</label>
              <input id="admin-staff-edit-phone" maxLength={32} value={phone} onChange={(e) => setPhone(e.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-role" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Role / Designation</label>
              <select id="admin-staff-edit-role" value={roleLabel} onChange={(e) => setRoleLabel(e.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                {roleLabel && !ADMIN_STAFF_ROLE_OPTIONS.includes(roleLabel as (typeof ADMIN_STAFF_ROLE_OPTIONS)[number]) && (
                  <option value={roleLabel}>{roleLabel}</option>
                )}
                {ADMIN_STAFF_ROLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-salary" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Base Salary ({currency})</label>
              <input id="admin-staff-edit-salary" type="text" inputMode="decimal" maxLength={12} value={salaryRupees} onChange={(e) => { const c = e.target.value.replace(/[^0-9.]/g, ''); const p = c.split('.'); setSalaryRupees((p.length > 2 ? `${p[0]}.${p.slice(1).join('')}` : c).slice(0, 12)); }} placeholder="e.g. 25000" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="admin-staff-edit-currency" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Currency</label>
            <select id="admin-staff-edit-currency" value={currency} onChange={(e) => setCurrency(e.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              {ADMIN_STAFF_CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>{c.label}</option>
              ))}
            </select>
          </div>

          {onUploadPhoto && (
            <div className="space-y-1.5 rounded-xl border border-border bg-surface-highlight px-3 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <AdminStaffDirectoryAvatar name={manager.name} photoUrl={previewPhotoUrl ?? manager.photoUrl} sizeClass="h-11 w-11 text-xs" />
                  <span className="text-xs text-text-secondary">Profile Photo (PNG/JPG/WEBP, max 2 MB)</span>
                </div>
                <label htmlFor="admin-staff-edit-photo" className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-within:ring-2 focus-within:ring-focus-ring${isUploadingPhoto ? ' opacity-50 pointer-events-none' : ''}`}>
                  {isUploadingPhoto ? 'Uploading...' : 'Upload New Photo'}
                  <input
                    id="admin-staff-edit-photo"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={isUploadingPhoto}
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (!f) return;
                      if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type)) {
                        setPhotoError('Please choose a PNG, JPG, or WEBP image.');
                        return;
                      }
                      if (f.size > 2 * 1024 * 1024) {
                        setPhotoError('Image must be 2 MB or smaller.');
                        return;
                      }
                      setPhotoError(null);
                      const nextPreview = URL.createObjectURL(f);
                      setPreviewPhotoUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return nextPreview; });
                      setIsUploadingPhoto(true);
                      void onUploadPhoto(manager.id, f).then((ok) => {
                        if (!ok) {
                          setPhotoError('Profile photo upload failed. Please retry.');
                          setPreviewPhotoUrl((prev) => { if (prev === nextPreview) { URL.revokeObjectURL(nextPreview); return null; } return prev; });
                        }
                      }).finally(() => setIsUploadingPhoto(false));
                    }}
                  />
                </label>
              </div>
              {photoError && <p role="alert" className="text-xs font-medium text-danger-text">{photoError}</p>}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-border pt-3">
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-bank-name" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Bank Name</label>
              <input id="admin-staff-edit-bank-name" maxLength={80} value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="HDFC Bank" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-account" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Masked Account</label>
              <input id="admin-staff-edit-account" maxLength={32} value={accountNoMasked} onChange={(e) => setAccountNoMasked(e.target.value)} placeholder="XXXX1234" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-ifsc" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">IFSC Code</label>
              <input id="admin-staff-edit-ifsc" maxLength={11} value={ifsc} onChange={(e) => setIfsc(e.target.value.toUpperCase())} placeholder="HDFC0001234" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-sm uppercase text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-staff-edit-upi" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">UPI ID</label>
              <input id="admin-staff-edit-upi" maxLength={100} value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@bank" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">{error}</p>
          )}

          <DialogFooter className="flex justify-end gap-2.5 pt-2">
            <button type="button" disabled={isSaving} onClick={onClose} className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} data-testid="admin-staff-edit-save-btn" className="min-h-11 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50">
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

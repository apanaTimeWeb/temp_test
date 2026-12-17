'use client';
// RESPONSIBILITY: Handle manager transfer assignment with mandatory audit reasoning.
import { useState } from 'react';
import { X, UserCheck } from 'lucide-react';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

interface SuperadminBranchesOverviewTransferManagerModalProps {
  branch: SuperadminBranchRecord;
  onClose: () => void;
  onConfirmTransfer: (id: string, newManager: { name: string; email: string; phone: string }, reason: string) => void;
}

export default function SuperadminBranchesOverviewTransferManagerModal({
  branch,
  onClose,
  onConfirmTransfer,
}: SuperadminBranchesOverviewTransferManagerModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState<'name' | 'email' | 'phone' | 'reason' | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setInvalidField('name');
      setError('Please provide the new manager name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setInvalidField('email');
      setError('Please enter a valid manager email address (e.g. name@domain.com).');
      return;
    }
    if (phone.trim() && phone.trim().replace(/\D/g, '').length < 10) {
      setInvalidField('phone');
      setError('Please enter a valid 10+ digit contact phone number.');
      return;
    }
    if (!reason.trim() || reason.trim().length < 5) {
      setInvalidField('reason');
      setError('Transfer reason must be at least 5 characters.');
      return;
    }
    setInvalidField(null);
    setError('');
    onConfirmTransfer(branch.id, { name: name.trim(), email: email.trim(), phone: phone.trim() }, reason.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-primary">
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2.5 rounded-xl bg-info-bg border border-border text-info-text">
            <UserCheck size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-text-primary">Transfer Branch Manager</h2>
            <p className="text-xs text-text-secondary">{branch.name} ({branch.code})</p>
          </div>
        </div>

        <div className="my-4 p-3 rounded-xl border border-border bg-card text-xs text-text-secondary">
          <p className="text-text-secondary">Current Manager:</p>
          <p className="font-semibold text-text-primary mt-0.5">{branch.managerName} ({branch.managerEmail})</p>
          <p className="text-xs text-text-secondary mt-1">Branch Manager role grants access strictly to this branch desk only.</p>
        </div>

        {error && <p className="text-xs text-danger mb-3" role="alert">{error}</p>}

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div>
            <label htmlFor="transfer-manager-name" className="block text-xs font-semibold text-secondary mb-1">New Manager Name *</label>
            <input
              id="transfer-manager-name"
              maxLength={100}
              type="text"
              placeholder="e.g. Ramesh Kumar"
              value={name}
              aria-invalid={invalidField === 'name'}
              onChange={(e) => { setName(e.target.value); if (invalidField === 'name') { setInvalidField(null); setError(''); } }}
              className={`w-full rounded-xl border bg-input p-2 text-xs text-text-primary outline-none ${invalidField === 'name' ? 'border-danger focus:border-danger' : 'border-border focus:border-border-focus'}`}
            />
          </div>

          <div>
            <label htmlFor="transfer-manager-email" className="block text-xs font-semibold text-secondary mb-1">New Manager Email *</label>
            <input
              id="transfer-manager-email"
              maxLength={254}
              type="email"
              placeholder="ramesh@libraryos.io"
              value={email}
              aria-invalid={invalidField === 'email'}
              onChange={(e) => { setEmail(e.target.value); if (invalidField === 'email') { setInvalidField(null); setError(''); } }}
              className={`w-full rounded-xl border bg-input p-2 text-xs text-text-primary outline-none ${invalidField === 'email' ? 'border-danger focus:border-danger' : 'border-border focus:border-border-focus'}`}
            />
          </div>

          <div>
            <label htmlFor="transfer-manager-phone" className="block text-xs font-semibold text-secondary mb-1">Contact Phone</label>
            <input
              id="transfer-manager-phone"
              maxLength={15}
              type="tel"
              inputMode="tel"
              pattern="^[0-9+\-\s()]{7,15}$"
              placeholder="e.g. +91 98765 43210"
              value={phone}
              aria-invalid={invalidField === 'phone'}
              onChange={(e) => { setPhone(e.target.value.replace(/[^0-9+\-\s()]/g, '')); if (invalidField === 'phone') { setInvalidField(null); setError(''); } }}
              className={`w-full rounded-xl border bg-input p-2 text-xs text-text-primary outline-none ${invalidField === 'phone' ? 'border-danger focus:border-danger' : 'border-border focus:border-border-focus'}`}
            />
          </div>

          <div>
            <label htmlFor="transfer-manager-reason" className="block text-xs font-semibold text-secondary mb-1">Transfer Reason / Audit Note *</label>
            <textarea
              id="transfer-manager-reason"
              maxLength={1000}
              rows={2}
              placeholder="e.g. Relocation, role rotation, or new staff appointment..."
              value={reason}
              aria-invalid={invalidField === 'reason'}
              onChange={(e) => { setReason(e.target.value); if (invalidField === 'reason') { setInvalidField(null); setError(''); } }}
              className={`w-full rounded-xl border bg-input p-2 text-xs text-text-primary placeholder:text-text-secondary outline-none ${invalidField === 'reason' ? 'border-danger focus:border-danger' : 'border-border focus:border-border-focus'}`}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-secondary hover:bg-surface-elevated motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-xs font-bold text-on-primary shadow-sm active:scale-95 motion-safe:transition-all cursor-pointer motion-safe:active:scale-95"
            >
              Confirm Transfer & Log
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

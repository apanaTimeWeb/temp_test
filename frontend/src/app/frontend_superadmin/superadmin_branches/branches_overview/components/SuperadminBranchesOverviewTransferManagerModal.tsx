'use client';
// RESPONSIBILITY: Handle manager transfer assignment with RHF v7 + Zod validation and audit reasoning.
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, UserCheck } from 'lucide-react';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

const TransferManagerFormSchema = z.object({
  name: z.string().trim().min(1, 'Please provide the new manager name.').max(100),
  email: z.string().trim().email('Please enter a valid manager email address (e.g. name@domain.com).').max(254),
  phone: z
    .string()
    .trim()
    .max(15)
    .refine((v) => !v || v.replace(/\D/g, '').length >= 10, 'Please enter a valid 10+ digit contact phone number.'),
  reason: z.string().trim().min(5, 'Transfer reason must be at least 5 characters.').max(1000),
});

type TransferManagerFormValues = z.infer<typeof TransferManagerFormSchema>;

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
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TransferManagerFormValues>({
    resolver: zodResolver(TransferManagerFormSchema),
    defaultValues: { name: '', email: '', phone: '', reason: '' },
    mode: 'onSubmit',
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const onSubmit = (values: TransferManagerFormValues) => {
    onConfirmTransfer(branch.id, { name: values.name, email: values.email, phone: values.phone }, values.reason);
    onClose();
  };

  const firstError = errors.name?.message || errors.email?.message || errors.phone?.message || errors.reason?.message;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transfer-manager-title"
        className="relative w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary"
      >
        <button type="button" onClick={onClose} aria-label="Close transfer manager dialog" className="absolute top-4 right-4 text-text-secondary hover:text-text-primary cursor-pointer">
          <X size={18} aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2.5 rounded-xl bg-info-bg border border-border text-info-text">
            <UserCheck size={22} aria-hidden="true" />
          </div>
          <div>
            <h2 id="transfer-manager-title" className="text-lg font-bold text-text-primary">Transfer Branch Manager</h2>
            <p className="text-xs text-text-secondary">{branch.name} ({branch.code})</p>
          </div>
        </div>

        <div className="my-4 p-3 rounded-xl border border-border bg-card text-xs text-text-secondary">
          <p className="text-text-secondary">Current Manager:</p>
          <p className="font-semibold text-text-primary mt-0.5">{branch.managerName} ({branch.managerEmail})</p>
          <p className="text-xs text-text-secondary mt-1">Branch Manager role grants access strictly to this branch desk only.</p>
        </div>

        {firstError && <p className="text-xs text-danger-text mb-3" role="alert">{firstError}</p>}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
          <div>
            <label htmlFor="transfer-manager-name" className="block text-xs font-semibold text-text-secondary mb-1">New Manager Name *</label>
            <input
              id="transfer-manager-name"
              maxLength={100}
              type="text"
              placeholder="e.g. Ramesh Kumar"
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
              className={`w-full rounded-xl border bg-input p-2 text-xs text-text-primary outline-none ${errors.name ? 'border-danger-border focus:border-danger-border' : 'border-border focus:border-border-focus'}`}
            />
          </div>

          <div>
            <label htmlFor="transfer-manager-email" className="block text-xs font-semibold text-text-secondary mb-1">New Manager Email *</label>
            <input
              id="transfer-manager-email"
              maxLength={254}
              type="email"
              placeholder="ramesh@libraryos.io"
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
              className={`w-full rounded-xl border bg-input p-2 text-xs text-text-primary outline-none ${errors.email ? 'border-danger-border focus:border-danger-border' : 'border-border focus:border-border-focus'}`}
            />
          </div>

          <div>
            <label htmlFor="transfer-manager-phone" className="block text-xs font-semibold text-text-secondary mb-1">Contact Phone</label>
            <input
              id="transfer-manager-phone"
              maxLength={15}
              type="tel"
              inputMode="tel"
              pattern="^[0-9+\-\s()]{7,15}$"
              placeholder="e.g. +91 98765 43210"
              aria-invalid={Boolean(errors.phone)}
              {...register('phone', {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  e.target.value = e.target.value.replace(/[^0-9+\-\s()]/g, '');
                },
              })}
              className={`w-full rounded-xl border bg-input p-2 text-xs text-text-primary outline-none ${errors.phone ? 'border-danger-border focus:border-danger-border' : 'border-border focus:border-border-focus'}`}
            />
          </div>

          <div>
            <label htmlFor="transfer-manager-reason" className="block text-xs font-semibold text-text-secondary mb-1">Transfer Reason / Audit Note *</label>
            <textarea
              id="transfer-manager-reason"
              maxLength={1000}
              rows={2}
              placeholder="e.g. Relocation, role rotation, or new staff appointment..."
              aria-invalid={Boolean(errors.reason)}
              {...register('reason')}
              className={`w-full rounded-xl border bg-input p-2 text-xs text-text-primary placeholder:text-text-secondary outline-none ${errors.reason ? 'border-danger-border focus:border-danger-border' : 'border-border focus:border-border-focus'}`}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:bg-surface-elevated motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-xs font-bold text-on-primary shadow-sm motion-safe:transition-all cursor-pointer motion-safe:active:scale-95"
            >
              Confirm Transfer & Log
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

'use client';

// RESPONSIBILITY: Edit modal for coupon maxUses and validUntil via live PATCH /api/v1/admin/members/coupons/:id.
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import type { AdminCouponsCoupon } from '@/app/frontend_admin/admin_members/members_coupons/schemas/AdminMembersCouponsSchema';
import { Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AdminMembersCouponsEditDialogProps {
  coupon: AdminCouponsCoupon | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: { maxUses: number; validUntil: string }) => void;
}

export function AdminMembersCouponsEditDialog({
  coupon,
  isSaving,
  onClose,
  onSave,
}: AdminMembersCouponsEditDialogProps) {
  const [maxUses, setMaxUses] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!coupon) return;
    setMaxUses(String(coupon.maxUses ?? 100));
    setValidUntil(coupon.expiry ? coupon.expiry.slice(0, 10) : '');
    setError(null);
  }, [coupon]);

  if (!coupon) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMax = Number(maxUses);
    if (!Number.isInteger(parsedMax) || parsedMax < 1) {
      setError('Maximum uses must be a positive whole number.');
      return;
    }
    if (typeof coupon.usedCount === 'number' && parsedMax < coupon.usedCount) {
      setError(`Maximum uses cannot be less than already redeemed (${coupon.usedCount}).`);
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(validUntil)) {
      setError('Enter a valid expiry date (YYYY-MM-DD).');
      return;
    }
    setError(null);
    onSave({ maxUses: parsedMax, validUntil });
  };

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isSaving) onClose(); }}>
      <DialogContent className="relative w-full max-w-md rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog">
        <DialogTitle className="flex items-center gap-2 text-lg font-bold text-text-primary">
          <Pencil size={18} className="text-primary-text" aria-hidden="true" />
          Edit Coupon — {coupon.code}
        </DialogTitle>
        <DialogDescription className="mt-1 text-xs text-text-secondary">
          Update usage limit and expiry date for this coupon.
        </DialogDescription>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-coupon-edit-max-uses" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
              Maximum Uses
            </label>
            <input
              id="admin-coupon-edit-max-uses"
              type="number"
              min={Math.max(1, coupon.usedCount ?? 1)}
              step={1}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-coupon-edit-expiry" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
              Expiry Date
            </label>
            <input
              id="admin-coupon-edit-expiry"
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
              {error}
            </p>
          )}

          <DialogFooter className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              data-testid="admin-coupon-edit-save-btn"
              className="min-h-11 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

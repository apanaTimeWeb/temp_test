// components/AdminAssetsRegisterAddModal.tsx
'use client';
import type {
AdminAssetAmcStatus,
AdminAssetCategory,
CreateAssetPayload,
} from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { PlusCircle,ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { AdminAssetsRegisterAddFormFields } from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterAddFormFields';

interface Props {
  isOpen: boolean;
  isSubmitting: boolean;
  branches: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSubmit: (payload: CreateAssetPayload) => Promise<boolean>;
}

export function AdminAssetsRegisterAddModal({
  isOpen,
  isSubmitting,
  branches,
  onClose,
  onSubmit,
}: Props) {
  const tModal = useTranslations('ADMIN_ASSETS_REGISTER.MODAL_ADD');

  const [assetCode, setAssetCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AdminAssetCategory>('AC_HVAC');
  const [branchId, setBranchId] = useState(branches[0]?.id ?? '');

  const wasOpenRef = useRef(false);
  const getToday = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  useEffect(() => {
    if (branches.length > 0 && (!branchId || !branches.some((b) => b.id === branchId))) {
      setBranchId(branches[0]!.id);
    }
  }, [branchId, branches]);
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setAssetCode(''); setName(''); setCategory('AC_HVAC'); setBranchId(branches[0]?.id ?? '');
      setLocationWithinBranch(''); setPurchaseDate(getToday()); setPurchaseCostRupees('');
      setVendorName(''); setVendorContact(''); setWarrantyExpiryDate('');
      setAmcStatus('UNDER_WARRANTY'); setSerialNumber(''); setNotes(''); setValidationError(null);
    } else if (!isOpen) {
      setValidationError(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, branches]);
  const [locationWithinBranch, setLocationWithinBranch] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [purchaseCostRupees, setPurchaseCostRupees] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [vendorContact, setVendorContact] = useState('');
  const [warrantyExpiryDate, setWarrantyExpiryDate] = useState('');
  const [amcStatus, setAmcStatus] = useState<AdminAssetAmcStatus>('UNDER_WARRANTY');
  const [serialNumber, setSerialNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (!assetCode.trim() || !name.trim() || !locationWithinBranch.trim() || !vendorName.trim()) {
      setValidationError(tModal('VALIDATION_REQUIRED'));
      return;
    }
    if (!branchId) {
      setValidationError(tModal('VALIDATION_BRANCH'));
      return;
    }
    const rawCost = purchaseCostRupees.trim();
    const costRupees = Number(rawCost);
    if (!/^\d+(?:\.\d{1,2})?$/.test(rawCost) || !Number.isFinite(costRupees) || costRupees <= 0) {
      setValidationError(tModal('VALIDATION_COST'));
      return;
    }
    if (warrantyExpiryDate && purchaseDate && warrantyExpiryDate < purchaseDate) {
      setValidationError(tModal('VALIDATION_WARRANTY_ORDER'));
      return;
    }

    const branch = branches.find((b) => b.id === branchId);
    const branchName = branch?.name ?? '';

    const payload: CreateAssetPayload = {
      assetCode: assetCode.trim().toUpperCase(),
      name: name.trim(),
      category,
      branchId,
      branchName,
      locationWithinBranch: locationWithinBranch.trim(),
      purchaseDate,
      purchaseCost: Math.round(costRupees * 100),
      vendorName: vendorName.trim(),
      vendorContact: vendorContact.trim(),
      warrantyExpiryDate: warrantyExpiryDate || '',
      amcStatus,
      serialNumber: serialNumber.trim() ? serialNumber.trim() : undefined,
      notes: notes.trim() ? notes.trim() : undefined,
    };

    const success = await onSubmit(payload);
    if (success) {
      setAssetCode('');
      setName('');
      setLocationWithinBranch('');
      setPurchaseCostRupees('');
      setVendorName('');
      setVendorContact('');
      setWarrantyExpiryDate('');
      setSerialNumber('');
      setNotes('');
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !isSubmitting) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-primary-text" aria-hidden="true" />
              <DialogTitle>{tModal('TITLE')}</DialogTitle>
            </div>
            <DialogDescription>{tModal('DESCRIPTION')}</DialogDescription>
          </DialogHeader>

          {validationError && (
            <div role="alert" className="rounded-md bg-danger-bg p-2.5 text-xs font-medium text-danger-text">
              {validationError}
            </div>
          )}

          <AdminAssetsRegisterAddFormFields
            assetCode={assetCode}
            setAssetCode={setAssetCode}
            name={name}
            setName={setName}
            category={category}
            setCategory={setCategory}
            branchId={branchId}
            setBranchId={setBranchId}
            branches={branches}
            locationWithinBranch={locationWithinBranch}
            setLocationWithinBranch={setLocationWithinBranch}
            purchaseCostRupees={purchaseCostRupees}
            setPurchaseCostRupees={setPurchaseCostRupees}
            purchaseDate={purchaseDate}
            setPurchaseDate={setPurchaseDate}
            warrantyExpiryDate={warrantyExpiryDate}
            setWarrantyExpiryDate={setWarrantyExpiryDate}
            vendorName={vendorName}
            setVendorName={setVendorName}
            vendorContact={vendorContact}
            setVendorContact={setVendorContact}
            amcStatus={amcStatus}
            setAmcStatus={setAmcStatus}
            serialNumber={serialNumber}
            setSerialNumber={setSerialNumber}
            notes={notes}
            setNotes={setNotes}
          />

          <DialogFooter className="gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {tModal('CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 motion-safe:transition-colors"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{isSubmitting ? tModal('REGISTERING') : tModal('SUBMIT')}</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAssetsRegisterAddModal;

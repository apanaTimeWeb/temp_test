'use client';
// RESPONSIBILITY: Render the student KYC and document upload section during admission. It does not own backend persistence or cross-feature business logic.

import type { ManagerMembersNewAdmissionAdmissionFormValues } from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionAdmissionSchema';
import { CheckCircle2,FileText,Upload } from 'lucide-react';
import { useState } from 'react';
import type { UseFormSetValue,UseFormWatch } from 'react-hook-form';
import { toast } from '@/lib/toast';

const ALLOWED_DOC_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
const MAX_DOC_BYTES = 5 * 1024 * 1024;

export interface ManagerMembersNewAdmissionAdmissionDocumentSectionProps {
  setValue?: UseFormSetValue<ManagerMembersNewAdmissionAdmissionFormValues>;
  watch?: UseFormWatch<ManagerMembersNewAdmissionAdmissionFormValues>;
  onDocumentFileChange?: (file: File | null) => void;
}

export function ManagerMembersNewAdmissionAdmissionDocumentSection({
  setValue,
  onDocumentFileChange,
}: ManagerMembersNewAdmissionAdmissionDocumentSectionProps = {}) {
  const [docType, setDocType] = useState('Aadhaar Card');
  const [docNumber, setDocNumber] = useState('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const isAadhaar = docType === 'Aadhaar Card';
  const aadhaarInvalid = isAadhaar && docNumber.length > 0 && docNumber.length !== 12;

  const sanitizeDocNumber = (type: string, raw: string) =>
    type === 'Aadhaar Card'
      ? raw.replace(/\D/g, '').slice(0, 12)
      : raw.replace(/[^a-zA-Z0-9 -]/g, '').slice(0, 30);

  const syncDocumentToForm = (type: string, numberVal: string, fileName: string | null) => {
    if (setValue) {
      const sanitizedNum = sanitizeDocNumber(type, numberVal);
      setValue(
        'documents',
        [
          {
            id: 'doc-kyc-1',
            type,
            number: sanitizedNum,
            fileName: fileName || `${type.toLowerCase().replace(/\s+/g, '_')}.pdf`,
            status: 'Pending',
            uploadDate: new Intl.DateTimeFormat('en-CA').format(new Date()),
          },
        ],
        { shouldValidate: true, shouldDirty: true }
      );
    }
  };

  const hasValidDocSignature = (bytes: Uint8Array, mime: string): boolean => {
    if (mime === 'application/pdf') return bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
    if (mime === 'image/png') return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    if (mime === 'image/jpeg') return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (mime === 'image/webp') return bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    return false;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!ALLOWED_DOC_TYPES.has(file.type)) {
      toast.error('Only PDF, JPG, PNG, and WEBP documents are allowed.', { id: 'admission-doc-type-err' });
      return;
    }
    if (file.size === 0) {
      toast.error('Selected KYC document is empty (0 bytes).', { id: 'admission-doc-size-err' });
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      toast.error('KYC document exceeds maximum size of 5 MB.', { id: 'admission-doc-size-err' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const bytes = reader.result instanceof ArrayBuffer ? new Uint8Array(reader.result) : new Uint8Array();
      if (!hasValidDocSignature(bytes, file.type)) {
        toast.error('Document contents do not match a valid PDF, JPG, PNG, or WEBP file.', { id: 'admission-doc-type-err' });
        return;
      }
      setSelectedFileName(file.name);
      onDocumentFileChange?.(file);
      syncDocumentToForm(docType, docNumber, file.name);
    };
    reader.readAsArrayBuffer(file.slice(0, 16));
  };

  const handleDocNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = sanitizeDocNumber(docType, e.target.value);
    setDocNumber(sanitized);
    syncDocumentToForm(docType, sanitized, selectedFileName);
  };

  const handleDocTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value;
    const nextNumber = sanitizeDocNumber(newType, docNumber);
    setDocType(newType);
    setDocNumber(nextNumber);
    syncDocumentToForm(newType, nextNumber, selectedFileName);
  };

  return (
    <section className="mgr-card" aria-labelledby="manager-students-admission-documents">
      <div className="mgr-card-header">
        <div className="mgr-section-number">03</div>
        <h2 id="manager-students-admission-documents" className="mgr-section-title">KYC & Document Upload</h2>
      </div>
      <div className="mgr-card-body">
        <div className="mgr-form-grid">
          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-doc-type">Document Type</label>
            <div className="mgr-input-icon-wrap">
              <FileText size={18} strokeWidth={2} className="mgr-input-icon" />
              <select name="admission_doc_type"
                id="admission-doc-type"
                value={docType}
                onChange={handleDocTypeChange}
                className="mgr-select mgr-input-with-icon"
              >
                <option value="Aadhaar Card">Aadhaar Card (UIDAI)</option>
                <option value="PAN Card">PAN Card</option>
                <option value="Passport">Passport</option>
                <option value="Driving License">Driving License</option>
                <option value="Voter ID">Voter ID (EPIC)</option>
                <option value="Student ID Card">College / Student ID Card</option>
              </select>
            </div>
          </div>

          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-doc-number">{docType} Number / ID</label>
            <input name="admission_doc_number"
              id="admission-doc-number"
              type="text"
              inputMode={isAadhaar ? 'numeric' : 'text'}
              value={docNumber}
              onChange={handleDocNumberChange}
              maxLength={isAadhaar ? 12 : 30}
              pattern={isAadhaar ? '^[0-9]{12}$' : undefined}
              aria-invalid={aadhaarInvalid}
              aria-describedby={isAadhaar ? 'admission-doc-aadhaar-hint' : undefined}
              placeholder={isAadhaar ? 'Enter 12-digit Aadhaar (e.g. 548912345678)' : `Enter ${docType} number`}
              className={`mgr-input ${aadhaarInvalid ? 'border-danger' : ''}`}
            />
            {isAadhaar && (
              <p
                id="admission-doc-aadhaar-hint"
                role={aadhaarInvalid ? 'alert' : undefined}
                className={`mt-1 text-xs ${aadhaarInvalid ? 'text-danger font-semibold' : docNumber.length === 12 ? 'text-success font-medium' : 'text-text-secondary'}`}
              >
                {aadhaarInvalid
                  ? `Aadhaar number must be exactly 12 digits (${docNumber.length}/12)`
                  : docNumber.length === 12
                    ? 'Valid 12-digit Aadhaar format (12/12)'
                    : 'Numeric 12 digits only'}
              </p>
            )}
          </div>

          <div className="mgr-form-field mgr-form-field-full min-w-0">
            <label className="mgr-label" htmlFor="admission-doc-file">
              Upload Document File (PDF / JPG / PNG) <span className="text-text-secondary font-normal text-xs">(Optional)</span>
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
              <label
                htmlFor="admission-doc-file"
                className="mgr-btn-ghost cursor-pointer flex items-center justify-center gap-2 border border-border px-4 py-2 rounded-lg text-sm font-medium hover:bg-card shrink-0"
              >
                <Upload size={16} />
                <span>Choose File</span>
              </label>
              <input name="admission_doc_file"
                id="admission-doc-file"
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={handleFileChange}
                className="sr-only"
              />
              {selectedFileName ? (
                <span className="flex items-center gap-1.5 text-xs text-success font-medium min-w-0 truncate">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span className="truncate">{selectedFileName}</span>
                </span>
              ) : (
                <span className="text-xs text-text-secondary truncate">No file selected (Optional during initial draft)</span>
              )}
            </div>
            <p className="text-xs text-text-secondary mt-1">Uploaded document will be accessible in student profile and Document Vault.</p>
          </div>
        </div>
      </div>
    </section>
  );
}


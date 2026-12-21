'use client';

import { AlertCircle, FileText, Paperclip, UploadCloud, X } from 'lucide-react';
import React, { useRef, useState } from 'react';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = /\.(png|jpg|jpeg|webp|pdf)$/i;
const ALLOWED_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);

interface ManagerSettingsHelpSupportAttachmentFieldProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
  label: string;
  hint: string;
  dropLabel: string;
  disabled?: boolean;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ManagerSettingsHelpSupportAttachmentField({
  file,
  onFileChange,
  label,
  hint,
  dropLabel,
  disabled = false,
}: ManagerSettingsHelpSupportAttachmentFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndSelect = (candidate: File | undefined) => {
    if (!candidate) return;
    if (!ALLOWED_EXTENSIONS.test(candidate.name) && !ALLOWED_MIMES.has(candidate.type)) {
      setError('Only PNG, JPG, WEBP, or PDF files are allowed (SVG is blocked for security).');
      onFileChange(null);
      return;
    }
    if (candidate.size === 0) {
      setError('Selected file is empty.');
      onFileChange(null);
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setError('File size exceeds the 5 MB limit.');
      onFileChange(null);
      return;
    }
    setError(null);
    onFileChange(candidate);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    validateAndSelect(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between mb-1.5">
        <label htmlFor="manager-ticket-attachment" className="flex items-center gap-2 text-sm font-semibold text-text-primary cursor-pointer">
          <span className="w-5 h-5 rounded-md bg-primary-subtle border border-primary text-text-primary flex items-center justify-center shrink-0">
            <Paperclip size={12} />
          </span>
          <span>{label}</span>
        </label>
        <span className="text-xs text-text-secondary font-normal">{hint}</span>
      </div>

      <input
        ref={inputRef}
        id="manager-ticket-attachment"
        data-testid="manager-ticket-attachment-input"
        type="file"
        accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          validateAndSelect(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {file ? (
        <div className="border border-primary rounded-xl p-3.5 bg-surface flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary-subtle text-text-primary flex items-center justify-center shrink-0">
              <FileText size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-primary truncate">{file.name}</p>
              <p className="text-xs text-text-secondary">{formatSize(file.size)}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setError(null);
              onFileChange(null);
            }}
            className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-danger hover:bg-danger-bg cursor-pointer shrink-0"
            aria-label="Remove attachment"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center bg-surface motion-safe:transition-all cursor-pointer ${
            isDragging ? 'border-primary bg-primary-subtle' : 'border-border hover:border-primary'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          <div className="w-12 h-12 rounded-xl bg-primary-subtle border border-primary flex items-center justify-center text-text-primary mb-2.5">
            <UploadCloud size={22} />
          </div>
          <p className="text-sm font-semibold text-text-primary mb-1">{dropLabel}</p>
          <p className="text-xs text-text-secondary">PNG, JPG, WEBP, or PDF (max 5 MB)</p>
        </div>
      )}

      {error && (
        <p className="flex items-center gap-1.5 text-xs text-danger mt-1.5" role="alert">
          <AlertCircle size={13} className="shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

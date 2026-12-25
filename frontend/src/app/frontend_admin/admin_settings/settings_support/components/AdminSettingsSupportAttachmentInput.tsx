'use client';

// RESPONSIBILITY: Optional PNG/JPG/WEBP/PDF file picker (max 5 MB) for Admin support ticket creation.

import { useRef, useState } from 'react';
import { Paperclip, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);
const ALLOWED_EXT_RE = /\.(png|jpe?g|webp|pdf)$/i;

interface AdminSettingsSupportAttachmentInputProps {
  file: File | null;
  onChange: (file: File | null) => void;
}

export function AdminSettingsSupportAttachmentInput({ file, onChange }: AdminSettingsSupportAttachmentInputProps) {
  const t = useTranslations('ADMIN_SUPPORT');
  const inputRef = useRef<HTMLInputElement>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const clearSelection = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleSelect = (selected: File | undefined) => {
    setErrorMsg('');
    if (!selected) { onChange(null); return; }
    const typeAllowed = ALLOWED_TYPES.has(selected.type) || (selected.type === '' && ALLOWED_EXT_RE.test(selected.name));
    if (!typeAllowed) { clearSelection(); setErrorMsg(t('ATTACHMENT_INVALID_TYPE')); return; }
    if (selected.size > MAX_BYTES) { clearSelection(); setErrorMsg(t('ATTACHMENT_TOO_LARGE')); return; }
    onChange(selected);
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor="admin-support-attachment-input" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
        {t('ATTACHMENT_LABEL')}
      </label>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface-highlight p-3">
        <Paperclip size={16} className="shrink-0 text-text-secondary" aria-hidden="true" />
        <input
          ref={inputRef}
          id="admin-support-attachment-input"
          data-testid="admin_support-attachment-input"
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf"
          className="text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-lg file:border file:border-border file:bg-card file:px-3 file:py-1 file:text-xs file:font-semibold file:text-text-primary hover:file:bg-surface-hover"
          onChange={(e) => handleSelect(e.target.files?.[0])}
        />
        {file && (
          <button
            type="button"
            data-testid="admin_support-attachment-remove"
            onClick={() => {
              onChange(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
            aria-label={t('ATTACHMENT_REMOVE')}
            className="min-h-11 inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
            <span>{Math.max(1, Math.round(file.size / 1024))} KB</span>
          </button>
        )}
      </div>
      <p className="text-xs text-text-secondary">{t('ATTACHMENT_ALLOWED_HINT')}</p>
      {errorMsg && <p role="alert" className="text-xs font-medium text-danger-text">{errorMsg}</p>}
    </div>
  );
}

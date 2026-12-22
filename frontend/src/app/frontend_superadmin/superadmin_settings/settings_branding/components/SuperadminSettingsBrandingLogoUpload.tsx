'use client';
import { useRef, type ChangeEvent, type FC } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { SuperadminSettingsBrandingLabel as Label } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingLabel';

interface SuperadminSettingsBrandingLogoUploadProps {
  label: string;
  buttonText: string;
  logoUrl?: string | null;
  logoFileName?: string | null;
  onLogoChange?: (logoUrl: string | null, fileName: string | null) => void;
}

const MAX_LOGO_BYTES = 90 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export const SuperadminSettingsBrandingLogoUpload: FC<SuperadminSettingsBrandingLogoUploadProps> = ({
  label,
  buttonText,
  logoUrl,
  logoFileName,
  onLogoChange,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error('Only PNG, JPG, or WEBP images are allowed (SVG blocked for security).', { id: 'branding-logo-upload-error' });
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error('Logo image must be 90 KB or smaller to fit JSON settings payload limit.', {
        id: 'branding-logo-upload-error',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:image/')) {
        toast.error('Invalid image file encoding.', { id: 'branding-logo-upload-error' });
        return;
      }
      onLogoChange?.(result, file.name);
      toast.success(`Selected logo: ${file.name}. Click Save Branding to persist.`, {
        id: 'branding-logo-upload-selected',
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div
        id="branding-logo-upload"
        className="flex flex-col items-center justify-center border-2 border-dashed border-border hover:border-border-focus rounded-2xl p-6 bg-surface motion-safe:transition-all text-center group"
      >
        <div className="h-16 w-16 rounded-2xl flex items-center justify-center text-3xl font-bold mb-3 bg-purple-bg border border-border text-purple-text shadow-card motion-safe:group-hover:scale-105 motion-safe:transition-transform overflow-hidden">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={label} className="h-full w-full object-contain p-1" />
          ) : (
            <span aria-hidden="true">📚</span>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          aria-label={label}
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            title="Upload brand logo (PNG, JPG, WEBP, max 90 KB)"
            onClick={() => inputRef.current?.click()}
            className="text-xs font-semibold text-text-primary flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-xl bg-card border border-border hover:border-border-focus motion-safe:transition-all"
            data-testid="superadmin-system-system-branding-logo-upload-btn"
          >
            <Upload size={13} className="text-purple-text" />
            <span>{logoFileName ?? buttonText}</span>
          </button>
          {logoUrl && (
            <button
              type="button"
              onClick={() => {
                if (inputRef.current) inputRef.current.value = '';
                onLogoChange?.(null, null);
              }}
              aria-label="Remove uploaded logo"
              className="text-xs font-semibold text-danger-text flex items-center gap-1 cursor-pointer px-2.5 py-1.5 rounded-xl bg-danger-bg border border-danger-border motion-safe:transition-all"
            >
              <Trash2 size={12} />
              <span>Remove</span>
            </button>
          )}
        </div>
        <span className="text-xs text-text-secondary mt-2">PNG, SVG, WEBP, or JPG (up to 256 KB)</span>
      </div>
    </div>
  );
};

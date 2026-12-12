'use client';
import { useRef, useState, type ChangeEvent, type FC } from 'react';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { SuperadminSettingsBrandingLabel as Label } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingLabel';

interface SuperadminSettingsBrandingLogoUploadProps {
  label: string;
  buttonText: string;
  tooltip: string;
}

export const SuperadminSettingsBrandingLogoUpload: FC<SuperadminSettingsBrandingLogoUploadProps> = ({
  label,
  buttonText,
  tooltip,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/svg+xml'].includes(file.type)) {
      toast.error('Only PNG, JPG, or SVG images are allowed', { id: 'branding-logo-upload-error' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo file must be 5MB or smaller', { id: 'branding-logo-upload-error' });
      return;
    }
    setSelectedFileName(file.name);
    toast.success(`Selected logo: ${file.name}`, { id: 'branding-logo-upload-selected' });
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div
        id="branding-logo-upload"
        className="flex flex-col items-center justify-center border-2 border-dashed border-indigo-500/30 hover:border-purple-500/50 rounded-2xl p-6 bg-slate-50/60 dark:bg-slate-950/60 motion-safe:transition-all text-center group"
      >
        <div className="h-16 w-16 rounded-2xl flex items-center justify-center text-3xl font-bold mb-3 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 border border-purple-500/30 text-purple-700 dark:text-purple-300 shadow-md group-hover:scale-105 motion-safe:transition-transform">
          📚
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/svg+xml"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          title={tooltip}
          onClick={() => inputRef.current?.click()}
          className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-500/30 hover:border-indigo-400 motion-safe:transition-all"
          data-testid="superadmin-system-system-branding-unavailable-copy-action-is-not-connected-to-configured-branding-data-1"
        >
          <Upload size={13} className="text-purple-600 dark:text-purple-400" />
          <span>{selectedFileName ?? buttonText}</span>
        </button>
        <span className="text-[11px] text-slate-500 mt-2">PNG, SVG, or JPG (200×200px recommended)</span>
      </div>
    </div>
  );
};

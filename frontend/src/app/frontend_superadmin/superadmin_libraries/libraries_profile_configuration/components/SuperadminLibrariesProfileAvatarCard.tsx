'use client';
// RESPONSIBILITY: Avatar uploader & viewer for libraries_profile_configuration persisted on backend disk (platform/avatars/).
// FLOW: SuperadminLibrariesProfileConfigurationPageClient -> SuperadminLibrariesProfileAvatarCard -> avatar hook

import React, { useRef } from 'react';
import { Camera, CheckCircle2, Trash2 } from 'lucide-react';
import { useSuperadminLibrariesProfileConfigurationAvatar } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/hooks/useSuperadminLibrariesProfileConfigurationAvatar';
import { useSuperadminLibrariesProfileConfigurationConfirm } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/hooks/useSuperadminLibrariesProfileConfigurationConfirm';

interface SuperadminLibrariesProfileAvatarCardProps {
  tCopy: (key: string, values?: Record<string, string | number>) => string;
  initials: string;
  hasAvatar: boolean;
  avatarUploadMessage: string;
  setAvatarUploadMessage: (msg: string) => void;
  setProfileErrorMessage: (msg: string) => void;
}

export default function SuperadminLibrariesProfileAvatarCard({
  tCopy,
  initials,
  hasAvatar,
  avatarUploadMessage,
  setAvatarUploadMessage,
  setProfileErrorMessage,
}: SuperadminLibrariesProfileAvatarCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const confirmAction = useSuperadminLibrariesProfileConfigurationConfirm();
  const { avatarUrl, isUploading, isRemoving, uploadFile, removeAvatar } =
    useSuperadminLibrariesProfileConfigurationAvatar({
      hasAvatar,
      tCopy,
      setAvatarUploadMessage,
      setProfileErrorMessage,
    });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void uploadFile(file);
  };

  const handleRemoveClick = async () => {
    const confirmed = await confirmAction(tCopy('COPY.PROFILE_AVATAR_REMOVE_CONFIRM'), {
      title: tCopy('COPY.PROFILE_AVATAR_REMOVE_TITLE'),
      confirmLabel: tCopy('COPY.PROFILE_AVATAR_REMOVE_BTN'),
      cancelLabel: tCopy('COPY.CONFIRM_DIALOG_CANCEL'),
      destructive: true,
    });
    if (confirmed) void removeAvatar();
  };

  const busy = isUploading || isRemoving;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl border border-border bg-surface">
      <div className="relative group shrink-0">
        <div className="h-20 w-20 rounded-full bg-primary border-2 border-border-focus flex items-center justify-center text-on-primary text-2xl font-black shadow-card select-none overflow-hidden">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt={tCopy('COPY.PROFILE_AVATAR_TITLE')} className="h-full w-full object-cover" />
          ) : initials}
        </div>
        <input
          id="profile-avatar-file-input"
          name="avatar"
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          aria-label={tCopy('COPY.PROFILE_AVATAR_INPUT_ARIA')}
          onChange={handleFileChange}
        />
        <button
          id="change-photo-btn"
          type="button"
          disabled={busy}
          title={tCopy('COPY.PROFILE_AVATAR_CHANGE_ARIA')}
          aria-label={tCopy('COPY.PROFILE_AVATAR_CHANGE_ARIA')}
          className="absolute inset-0 rounded-full bg-overlay-backdrop backdrop-blur-xs flex flex-col items-center justify-center opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-40 motion-safe:transition-opacity cursor-pointer"
          data-testid="superadmin-system-system-profile-change-photo-btn-1"
          onClick={() => { fileInputRef.current?.click(); }}
        >
          <Camera size={18} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
          <span className="text-xs font-semibold text-text-primary mt-0.5">{tCopy('COPY.PROFILE_AVATAR_CHANGE')}</span>
        </button>
      </div>
      <div className="text-center sm:text-left space-y-1.5 flex-1 min-w-0">
        <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
          <h4 className="text-sm font-bold text-text-primary">{tCopy('COPY.PROFILE_AVATAR_TITLE')}</h4>
          <span className={`px-2 py-0.5 rounded text-xs font-semibold border border-border ${hasAvatar ? 'bg-success-bg text-success-text' : 'bg-card text-text-secondary'}`}>
            {hasAvatar ? tCopy('COPY.PROFILE_AVATAR_SAVED_BADGE') : tCopy('COPY.PROFILE_AVATAR_DEFAULT_BADGE')}
          </span>
        </div>
        <p className="text-xs text-text-secondary">{tCopy('COPY.PROFILE_AVATAR_DESC')}</p>
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-0.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => { fileInputRef.current?.click(); }}
            className="inline-flex min-h-11 sm:min-h-8 items-center gap-1.5 px-3 py-1 rounded-lg border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-50 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <Camera size={14} strokeWidth={2} aria-hidden="true" />
            <span>{isUploading ? tCopy('COPY.PROFILE_AVATAR_UPLOADING') : tCopy('COPY.PROFILE_AVATAR_CHANGE')}</span>
          </button>
          {hasAvatar && (
            <button
              type="button"
              disabled={busy}
              onClick={() => { void handleRemoveClick(); }}
              className="inline-flex min-h-11 sm:min-h-8 items-center gap-1.5 px-3 py-1 rounded-lg border border-border bg-danger-bg text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              data-testid="superadmin_libraries_profile_configuration-remove-avatar-btn"
            >
              <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
              <span>{isRemoving ? tCopy('COPY.PROFILE_AVATAR_REMOVING') : tCopy('COPY.PROFILE_AVATAR_REMOVE_BTN')}</span>
            </button>
          )}
          <span className="text-xs text-text-secondary">{tCopy('COPY.PROFILE_AVATAR_RECOMMENDED')}</span>
        </div>
        {avatarUploadMessage && (
          <p role="status" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-success-bg px-2.5 py-1.5 text-xs text-success-text font-medium mt-1">
            <CheckCircle2 size={14} strokeWidth={2} className="text-success-text shrink-0" aria-hidden="true" />
            <span>{avatarUploadMessage}</span>
          </p>
        )}
      </div>
    </div>
  );
}

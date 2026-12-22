'use client';
/** Responsibility: Superadmin System Profile Page Client; delegates state to TanStack Query/RHF hook and wraps sections in error boundaries. */
/** Data-Flow: canonical route -> SuperadminLibrariesProfileConfigurationPageClient -> useSuperadminLibrariesProfileConfigurationForm -> /api/v1/superadmin/libraries/profile. */

import React, { useEffect, useRef, useState } from 'react';
import { useSuperadminLibrariesProfileConfigurationValidationMessage } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/hooks/useSuperadminLibrariesProfileConfigurationValidationMessage';
import { useSuperadminLibrariesProfileConfigurationForm } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/hooks/useSuperadminLibrariesProfileConfigurationForm';
import { SuperadminLibrariesProfileConfigurationCard as Card } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCard';
import { SuperadminLibrariesProfileConfigurationCardHeader as CardHeader } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCardHeader';
import { SuperadminLibrariesProfileConfigurationCardTitle as CardTitle } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCardTitle';
import { SuperadminLibrariesProfileConfigurationCardDescription as CardDescription } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCardDescription';
import { SuperadminLibrariesProfileConfigurationCardContent as CardContent } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCardContent';
import { SuperadminLibrariesProfileConfigurationCardFooter as CardFooter } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCardFooter';
import { SuperadminLibrariesProfileConfigurationButton as Button } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationButton';
import { SuperadminLibrariesProfileConfigurationInput as Input } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationInput';
import { SuperadminLibrariesProfileConfigurationLabel as Label } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationLabel';
import { User, Camera, ShieldCheck, Mail, Phone, CheckCircle2, AlertCircle, Check } from 'lucide-react';
import SuperadminLibrariesProfileHero from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileHero';
import SuperadminLibrariesProfileSecurityCard from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileSecurityCard';
import SuperadminLibrariesProfileDevicesCard from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileDevicesCard';
import SuperadminLibrariesProfileSectionBoundary from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileSectionBoundary';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png']);

const hasValidAvatarSignature = (bytes: Uint8Array, mimeType: string): boolean => {
  if (mimeType === 'image/png') {
    return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  return false;
};

/** Renders the superadmin profile configuration view. */
export default function SuperadminLibrariesProfileConfigurationPageClient() {
  const translateValidationMessage = useSuperadminLibrariesProfileConfigurationValidationMessage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const {
    tCopy, register, handleSubmit, errors, initials, profileTelemetry,
    isLoadingProfile, isRefreshingProfile, refetchProfile, isSavingProfile, isChangingPassword,
    profilePreviewMessage, setProfilePreviewMessage, profileErrorMessage, setProfileErrorMessage,
    avatarUploadMessage, setAvatarUploadMessage, handleSaveProfile, handleChangePassword,
  } = useSuperadminLibrariesProfileConfigurationForm();

  const boundaryProps = {
    title: tCopy('COPY.PROFILE_SECTION_ERROR_TITLE'),
    message: tCopy('COPY.PROFILE_SECTION_ERROR_MESSAGE'),
    retryLabel: tCopy('COPY.PROFILE_SECTION_RETRY'),
  };

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl && avatarPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  const handleAvatarFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setProfileErrorMessage(tCopy('COPY.PROFILE_AVATAR_INVALID_TYPE'));
      return;
    }
    if (file.size === 0) {
      setProfileErrorMessage('Selected avatar file is empty (0 bytes).');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setProfileErrorMessage(tCopy('COPY.PROFILE_AVATAR_TOO_LARGE'));
      return;
    }
    const headerReader = new FileReader();
    headerReader.onload = () => {
      const bytes = headerReader.result instanceof ArrayBuffer ? new Uint8Array(headerReader.result) : new Uint8Array();
      if (!hasValidAvatarSignature(bytes, file.type)) {
        setProfileErrorMessage('File contents do not match a valid PNG or JPG image.');
        return;
      }
      const nextUrl = URL.createObjectURL(file);
      setAvatarPreviewUrl((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      setProfileErrorMessage('');
      setAvatarUploadMessage(`Selected ${file.name} (local preview only — server avatar upload API is not yet wired).`);
    };
    headerReader.readAsArrayBuffer(file.slice(0, 16));
  };

  return (
    <div className="space-y-8 w-full max-w-full min-w-0 pb-16">
      <SuperadminLibrariesProfileSectionBoundary sectionName="hero" {...boundaryProps}>
        <SuperadminLibrariesProfileHero
          tCopy={tCopy}
          profileTelemetry={profileTelemetry}
          isLoadingProfile={isLoadingProfile}
          isRefreshingProfile={isRefreshingProfile}
          isSavingProfile={isSavingProfile}
          onRefresh={() => { void refetchProfile(); }}
        />
      </SuperadminLibrariesProfileSectionBoundary>

      <div className="grid grid-cols-1 gap-8">
        <SuperadminLibrariesProfileSectionBoundary sectionName="personal_info" {...boundaryProps}>
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-subtle border border-border text-primary-text shrink-0">
                    <ShieldCheck size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <CardTitle>{tCopy('COPY.PERSONAL_INFORMATION')}</CardTitle>
                    <CardDescription>{tCopy('COPY.UPDATE_YOUR_DISPLAY_NAME_EMAIL_AND_PHONE')}</CardDescription>
                  </div>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-primary-subtle text-primary-text border border-border">
                  {tCopy('COPY.PROFILE_PRIMARY_BADGE')}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <form
                id="superadmin-system-profile-form"
                className="space-y-6"
                noValidate
                onSubmit={handleSubmit(handleSaveProfile)}
                data-testid="superadmin-superadmin-system-profile-page-client-form-line-66"
              >
                <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl border border-border bg-surface">
                  <div className="relative group">
                    <div className="h-20 w-20 rounded-full bg-primary border-2 border-border-focus flex items-center justify-center text-on-primary text-2xl font-black shadow-card select-none overflow-hidden">
                      {avatarPreviewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={avatarPreviewUrl} alt={tCopy('COPY.PROFILE_AVATAR_TITLE')} className="h-full w-full object-cover" />
                      ) : initials}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg"
                      className="sr-only"
                      aria-label={tCopy('COPY.PROFILE_AVATAR_INPUT_ARIA')}
                      onChange={handleAvatarFileChange}
                    />
                    <button
                      id="change-photo-btn"
                      type="button"
                      title={tCopy('COPY.PROFILE_AVATAR_CHANGE_ARIA')}
                      aria-label={tCopy('COPY.PROFILE_AVATAR_CHANGE_ARIA')}
                      className="absolute inset-0 rounded-full bg-overlay-backdrop backdrop-blur-xs flex flex-col items-center justify-center text-on-primary opacity-0 group-hover:opacity-100 motion-safe:transition-opacity cursor-pointer"
                      data-testid="superadmin-system-system-profile-change-photo-btn-1"
                      onClick={() => { fileInputRef.current?.click(); }}
                    >
                      <Camera size={20} className="text-on-primary" aria-hidden="true" />
                      <span className="text-xs font-semibold mt-1">{tCopy('COPY.PROFILE_AVATAR_CHANGE')}</span>
                    </button>
                  </div>
                  <div className="text-center sm:text-left space-y-1 flex-1">
                    <div className="flex items-center justify-center sm:justify-start gap-2">
                      <h4 className="text-sm font-bold text-text-primary">{tCopy('COPY.PROFILE_AVATAR_TITLE')}</h4>
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-success-bg text-success-text border border-border">
                        {tCopy('COPY.PROFILE_AVATAR_PRIMARY')}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary">{tCopy('COPY.PROFILE_AVATAR_DESC')}</p>
                    <p className="text-xs text-text-secondary pt-0.5">{tCopy('COPY.PROFILE_AVATAR_RECOMMENDED')}</p>
                    {avatarUploadMessage && (
                      <p className="text-xs text-primary-text font-medium pt-1 flex items-center gap-1.5">
                        <Check size={13} className="text-success-text" aria-hidden="true" /> {avatarUploadMessage}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="profile-name">
                      <User size={13} className="text-primary-text" aria-hidden="true" />
                      {tCopy('COPY.FULL_NAME')}<span className="text-danger-text">*</span>
                    </Label>
                    <Input
                      id="profile-name"
                      maxLength={120}
                      {...register('fullName')}
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={errors.fullName ? 'profile-name-error' : undefined}
                      data-testid="superadmin_libraries_profile_configuration-profile-name"
                      placeholder={tCopy('COPY.PROFILE_NAME_PLACEHOLDER')}
                    />
                    {errors.fullName && (
                      <p id="profile-name-error" className="text-xs text-danger-text font-medium" role="alert">
                        {translateValidationMessage(errors.fullName.message)}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-email">
                      <Mail size={13} className="text-primary-text" aria-hidden="true" />
                      {tCopy('COPY.EMAIL')}<span className="text-danger-text">*</span>
                    </Label>
                    <Input
                      id="profile-email"
                      type="email"
                      maxLength={254}
                      {...register('email')}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'profile-email-error' : undefined}
                      data-testid="superadmin_libraries_profile_configuration-profile-email"
                      placeholder={tCopy('COPY.PROFILE_EMAIL_PLACEHOLDER')}
                    />
                    {errors.email && (
                      <p id="profile-email-error" className="text-xs text-danger-text font-medium" role="alert">
                        {translateValidationMessage(errors.email.message)}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-phone">
                      <Phone size={13} className="text-primary-text" aria-hidden="true" />
                      {tCopy('COPY.PHONE')}<span className="text-danger-text">*</span>
                    </Label>
                    <Input
                      id="profile-phone"
                      type="tel"
                      maxLength={24}
                      {...register('phone')}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'profile-phone-error' : undefined}
                      data-testid="superadmin_libraries_profile_configuration-profile-phone"
                      placeholder={tCopy('COPY.PROFILE_PHONE_PLACEHOLDER')}
                    />
                    {errors.phone && (
                      <p id="profile-phone-error" className="text-xs text-danger-text font-medium" role="alert">
                        {translateValidationMessage(errors.phone.message)}
                      </p>
                    )}
                  </div>
                </div>
              </form>

              {profileErrorMessage && (
                <div className="flex items-center gap-2.5 rounded-xl border border-border bg-danger-bg p-4 text-xs sm:text-sm text-danger-text" role="alert">
                  <AlertCircle size={18} className="text-danger-text shrink-0" aria-hidden="true" />
                  <span className="font-medium">{profileErrorMessage}</span>
                </div>
              )}

              {profilePreviewMessage && (
                <div className="flex items-center gap-2.5 rounded-xl border border-border bg-success-bg p-4 text-xs sm:text-sm text-success-text" role="status">
                  <CheckCircle2 size={18} className="text-success-text shrink-0" aria-hidden="true" />
                  <span className="font-medium">{profilePreviewMessage}</span>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                id="validate-profile-preview-btn"
                variant="ghost"
                onClick={handleSubmit(() => {
                  setProfileErrorMessage('');
                  setProfilePreviewMessage(tCopy('COPY.PROFILE_VERIFY_OK'));
                })}
                data-testid="superadmin_libraries_profile_configuration-validate-profile-preview-btn"
                className="w-full sm:w-auto text-xs"
              >
                <CheckCircle2 size={15} className="text-primary-text" aria-hidden="true" />
                {tCopy('COPY.PROFILE_VERIFY_INPUTS')}
              </Button>
              <Button
                type="submit"
                form="superadmin-system-profile-form"
                id="update-profile-btn"
                variant="primary"
                disabled={isSavingProfile}
                data-testid="superadmin_libraries_profile_configuration-update-profile-btn"
                className="w-full sm:w-auto"
              >
                <ShieldCheck size={16} aria-hidden="true" />
                {isSavingProfile ? tCopy('COPY.PROFILE_SAVING') : tCopy('COPY.PROFILE_SAVE_CHANGES')}
              </Button>
            </CardFooter>
          </Card>
        </SuperadminLibrariesProfileSectionBoundary>

        <SuperadminLibrariesProfileSectionBoundary sectionName="security" {...boundaryProps}>
          <SuperadminLibrariesProfileSecurityCard
            tCopy={tCopy}
            onChangePassword={handleChangePassword}
            isChangingPassword={isChangingPassword}
          />
        </SuperadminLibrariesProfileSectionBoundary>

        <SuperadminLibrariesProfileSectionBoundary sectionName="devices" {...boundaryProps}>
          <SuperadminLibrariesProfileDevicesCard
            tCopy={tCopy}
            mfaEnabled={profileTelemetry?.mfaEnabled}
            mfaMethod={profileTelemetry?.mfaMethod}
            activeSessions={profileTelemetry?.activeSessions}
            isLoading={isLoadingProfile}
          />
        </SuperadminLibrariesProfileSectionBoundary>
      </div>
    </div>
  );
}

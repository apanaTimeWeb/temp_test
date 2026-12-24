'use client';
/** Responsibility: Superadmin System Profile Page Client; delegates state to TanStack Query/RHF hook and wraps sections in error boundaries. */
/** Data-Flow: canonical route -> SuperadminLibrariesProfileConfigurationPageClient -> useSuperadminLibrariesProfileConfigurationForm -> /api/v1/superadmin/libraries/profile. */

import React from 'react';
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
import { User, ShieldCheck, Mail, Phone, CheckCircle2, AlertCircle } from 'lucide-react';
import SuperadminLibrariesProfileHero from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileHero';
import SuperadminLibrariesProfileAvatarCard from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileAvatarCard';
import SuperadminLibrariesProfileSecurityCard from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileSecurityCard';
import SuperadminLibrariesProfileDevicesCard from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileDevicesCard';
import SuperadminLibrariesProfileSectionBoundary from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileSectionBoundary';

/** Renders the superadmin profile configuration view. */
export default function SuperadminLibrariesProfileConfigurationPageClient() {
  const translateValidationMessage = useSuperadminLibrariesProfileConfigurationValidationMessage();
  const {
    tCopy, register, handleSubmit, errors, initials, profileTelemetry,
    isLoadingProfile, isRefreshingProfile, refetchProfile, isSavingProfile, isChangingPassword,
    revokingSessionId, profilePreviewMessage, profileErrorMessage, setProfileErrorMessage,
    avatarUploadMessage, setAvatarUploadMessage, handleSaveProfile, handleChangePassword, handleRevokeSession,
  } = useSuperadminLibrariesProfileConfigurationForm();

  const boundaryProps = {
    title: tCopy('COPY.PROFILE_SECTION_ERROR_TITLE'),
    message: tCopy('COPY.PROFILE_SECTION_ERROR_MESSAGE'),
    retryLabel: tCopy('COPY.PROFILE_SECTION_RETRY'),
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
                    <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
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
                <SuperadminLibrariesProfileAvatarCard
                  tCopy={tCopy}
                  initials={initials}
                  hasAvatar={Boolean(profileTelemetry?.hasAvatar)}
                  avatarUploadMessage={avatarUploadMessage}
                  setAvatarUploadMessage={setAvatarUploadMessage}
                  setProfileErrorMessage={setProfileErrorMessage}
                />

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
                      {tCopy('COPY.PHONE')}
                      <span className="text-xs font-normal text-text-secondary ms-1">{tCopy('COPY.PROFILE_PHONE_OPTIONAL')}</span>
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
                <div className="flex items-center gap-2.5 rounded-xl border border-danger bg-danger-bg p-4 text-xs sm:text-sm text-danger-text" role="alert">
                  <AlertCircle size={18} strokeWidth={2} className="text-danger-text shrink-0" aria-hidden="true" />
                  <span className="font-medium">{profileErrorMessage}</span>
                </div>
              )}

              {profilePreviewMessage && (
                <div className="flex items-center gap-2.5 rounded-xl border border-border bg-success-bg p-4 text-xs sm:text-sm text-success-text" role="status">
                  <CheckCircle2 size={18} strokeWidth={2} className="text-success-text shrink-0" aria-hidden="true" />
                  <span className="font-medium">{profilePreviewMessage}</span>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="submit"
                form="superadmin-system-profile-form"
                id="update-profile-btn"
                variant="primary"
                disabled={isSavingProfile}
                data-testid="superadmin_libraries_profile_configuration-update-profile-btn"
                className="w-full sm:w-auto min-h-11"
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
            activeSessionsTotal={profileTelemetry?.activeSessionsTotal}
            isLoading={isLoadingProfile}
            revokingSessionId={revokingSessionId}
            onRevokeSession={(sessionId) => { void handleRevokeSession(sessionId); }}
          />
        </SuperadminLibrariesProfileSectionBoundary>
      </div>
    </div>
  );
}

'use client';
/** Responsibility: Superadmin System Profile Page Client; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
/** Data-Flow: canonical route -> SuperadminLibrariesProfileConfigurationPageClient -> useSuperadminLibrariesProfileConfigurationForm -> /api/v1/superadmin/libraries/profile backend persistence. */

import React, { useRef, useState } from 'react';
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
import {
  User,
  Camera,
  ShieldCheck,
  Mail,
  Phone,
  CheckCircle2,
  AlertCircle,
  Check,
  Award,
  RefreshCw,
} from 'lucide-react';
import SuperadminLibrariesProfileSecurityCard from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileSecurityCard';
import SuperadminLibrariesProfileDevicesCard from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileDevicesCard';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png']);

/**
 * Renders the superadmin profile configuration view.
 */
export default function SuperadminLibrariesProfileConfigurationPageClient() {
  const translateValidationMessage = useSuperadminLibrariesProfileConfigurationValidationMessage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const {
    tCopy,
    register,
    handleSubmit,
    errors,
    initials,
    profileTelemetry,
    isLoadingProfile,
    isRefreshingProfile,
    refetchProfile,
    isSavingProfile,
    isChangingPassword,
    profilePreviewMessage,
    setProfilePreviewMessage,
    profileErrorMessage,
    setProfileErrorMessage,
    avatarUploadMessage,
    setAvatarUploadMessage,
    handleSaveProfile,
    handleChangePassword,
  } = useSuperadminLibrariesProfileConfigurationForm();

  const handleAvatarFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setProfileErrorMessage('Avatar must be a PNG or JPG image.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setProfileErrorMessage('Avatar file size must be 5MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarPreviewUrl(reader.result);
        setProfileErrorMessage('');
        setAvatarUploadMessage(`Selected "${file.name}" for local avatar preview.`);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-8 w-full max-w-full min-w-0 pb-16">
      {/* ── Top Hero Header ── */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-8 shadow-card">
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-subtle border border-border text-primary-text shadow-xs">
              <User size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary">
                  {tCopy("COPY.MY_PROFILE")}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                  <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                  {profileTelemetry?.status ?? (isLoadingProfile ? 'Loading...' : 'Active')}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-text-secondary mt-1 max-w-xl">
                Manage your superadmin profile details, contact information, and master security credentials.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={isRefreshingProfile || isSavingProfile}
              onClick={() => { void refetchProfile(); }}
              data-testid="superadmin_libraries_profile_configuration-refresh-btn"
              className="text-xs"
            >
              <RefreshCw size={14} className={isRefreshingProfile ? 'animate-spin' : ''} />
              {isRefreshingProfile ? 'Refreshing...' : 'Refresh'}
            </Button>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text shadow-xs">
              <ShieldCheck size={13} className="text-success-text" />
              Verified Superadmin
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text shadow-xs">
              <Award size={13} className="text-primary-text" />
              {profileTelemetry?.role ?? 'Root Authority'}
            </span>
          </div>
        </div>

        {/* Quick Identity Telemetry Bar */}
        <div className="mt-6 pt-5 border-t border-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-text-secondary block font-medium">Access Role</span>
            <span className="text-text-primary font-semibold mt-0.5 block">
              {profileTelemetry?.role ?? (isLoadingProfile ? 'Loading...' : 'SUPERADMIN')}
            </span>
          </div>
          <div>
            <span className="text-text-secondary block font-medium">2FA Protection</span>
            <span className="text-success-text font-semibold mt-0.5 flex items-center gap-1">
              <Check size={12} />{' '}
              {isLoadingProfile
                ? 'Checking...'
                : profileTelemetry?.mfaEnabled
                  ? `Active (${profileTelemetry.mfaMethod || 'TOTP'})`
                  : 'Not Enrolled'}
            </span>
          </div>
          <div>
            <span className="text-text-secondary block font-medium">Active Sessions</span>
            <span className="text-text-primary font-semibold mt-0.5 block">
              {isLoadingProfile
                ? 'Loading...'
                : profileTelemetry?.activeSessions && profileTelemetry.activeSessions.length > 0
                  ? `${profileTelemetry.activeSessions.length} Active Session(s)`
                  : 'Current JWT Session'}
            </span>
          </div>
          <div>
            <span className="text-text-secondary block font-medium">Profile Revision</span>
            <span className="text-primary-text font-semibold mt-0.5 block">
              {profileTelemetry ? `Rev #${profileTelemetry.revision}` : isLoadingProfile ? 'Loading...' : 'Platform Root'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* ── Card 1: Personal Information ── */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-subtle border border-border text-primary-text shrink-0">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <CardTitle>{tCopy("COPY.PERSONAL_INFORMATION")}</CardTitle>
                  <CardDescription>{tCopy("COPY.UPDATE_YOUR_DISPLAY_NAME_EMAIL_AND_PHONE")}</CardDescription>
                </div>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-primary-subtle text-primary-text border border-border">
                Primary Profile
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
              {/* Avatar Section */}
              <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl border border-border bg-surface">
                <div className="relative group">
                  <div className="h-20 w-20 rounded-full bg-primary border-2 border-border-focus flex items-center justify-center text-on-primary text-2xl font-black shadow-card select-none overflow-hidden">
                    {avatarPreviewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatarPreviewUrl} alt="Superadmin avatar preview" className="h-full w-full object-cover" />
                    ) : (
                      initials
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    className="sr-only"
                    aria-label="Choose profile avatar image"
                    onChange={handleAvatarFileChange}
                  />
                  <button
                    id="change-photo-btn"
                    type="button"
                    title="Upload or change profile avatar"
                    aria-label="Upload profile avatar"
                    className="absolute inset-0 rounded-full bg-overlay-backdrop backdrop-blur-xs flex flex-col items-center justify-center text-on-primary opacity-0 group-hover:opacity-100 motion-safe:transition-opacity cursor-pointer"
                    data-testid="superadmin-system-system-profile-change-photo-btn-1"
                    onClick={() => {
                      fileInputRef.current?.click();
                    }}
                  >
                    <Camera size={20} className="text-on-primary" />
                    <span className="text-xs font-semibold mt-1">Change</span>
                  </button>
                </div>
                <div className="text-center sm:text-left space-y-1 flex-1">
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <h4 className="text-sm font-bold text-text-primary">Super Administrator Avatar</h4>
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-success-bg text-success-text border border-border">Primary</span>
                  </div>
                  <p className="text-xs text-text-secondary">
                    Official avatar displayed across system audit logs, library branches, and communications.
                  </p>
                  <p className="text-xs text-text-secondary pt-0.5">Recommended format: Square JPG or PNG, minimum 400x400px.</p>
                  {avatarUploadMessage && (
                    <p className="text-xs text-primary-text font-medium pt-1 flex items-center gap-1.5">
                      <Check size={13} className="text-success-text" /> {avatarUploadMessage}
                    </p>
                  )}
                </div>
              </div>

              {/* Form Input Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="profile-name">
                    <User size={13} className="text-primary-text" />
                    {tCopy("COPY.FULL_NAME")}<span className="text-danger-text">*</span>
                  </Label>
                  <Input
                    id="profile-name"
                    {...register('fullName')}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? 'profile-name-error' : undefined}
                    data-testid="superadmin_libraries_profile_configuration-profile-name"
                    placeholder="Enter your full name"
                  />
                  {errors.fullName && (
                    <p id="profile-name-error" className="text-xs text-danger-text font-medium" role="alert">
                      {translateValidationMessage(errors.fullName.message)}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="profile-email">
                    <Mail size={13} className="text-primary-text" />
                    {tCopy("COPY.EMAIL")}<span className="text-danger-text">*</span>
                  </Label>
                  <Input
                    id="profile-email"
                    type="email"
                    {...register('email')}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'profile-email-error' : undefined}
                    data-testid="superadmin_libraries_profile_configuration-profile-email"
                    placeholder="admin@libraryos.com"
                  />
                  {errors.email && (
                    <p id="profile-email-error" className="text-xs text-danger-text font-medium" role="alert">
                      {translateValidationMessage(errors.email.message)}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="profile-phone">
                    <Phone size={13} className="text-primary-text" />
                    {tCopy("COPY.PHONE")}<span className="text-danger-text">*</span>
                  </Label>
                  <Input
                    id="profile-phone"
                    type="tel"
                    {...register('phone')}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'profile-phone-error' : undefined}
                    data-testid="superadmin_libraries_profile_configuration-profile-phone"
                    placeholder="+91 98765 43210"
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
                <AlertCircle size={18} className="text-danger-text shrink-0" />
                <span className="font-medium">{profileErrorMessage}</span>
              </div>
            )}

            {profilePreviewMessage && (
              <div className="flex items-center gap-2.5 rounded-xl border border-border bg-success-bg p-4 text-xs sm:text-sm text-success-text" role="status">
                <CheckCircle2 size={18} className="text-success-text shrink-0" />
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
                setProfilePreviewMessage('Profile fields validated successfully: all requirements satisfied.');
              })}
              data-testid="superadmin_libraries_profile_configuration-validate-profile-preview-btn"
              className="w-full sm:w-auto text-xs"
            >
              <CheckCircle2 size={15} className="text-primary-text" />
              Verify Inputs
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
              <ShieldCheck size={16} />
              {isSavingProfile ? 'Saving...' : 'Save Profile Changes'}
            </Button>
          </CardFooter>
        </Card>

        {/* ── Card 2: Password & Account Security ── */}
        <SuperadminLibrariesProfileSecurityCard
          tCopy={tCopy}
          onChangePassword={handleChangePassword}
          isChangingPassword={isChangingPassword}
        />

        {/* ── Card 3: Two-Factor Auth & Session Security ── */}
        <SuperadminLibrariesProfileDevicesCard
          mfaEnabled={profileTelemetry?.mfaEnabled}
          mfaMethod={profileTelemetry?.mfaMethod}
          activeSessions={profileTelemetry?.activeSessions}
          isLoading={isLoadingProfile}
        />
      </div>
    </div>
  );
}

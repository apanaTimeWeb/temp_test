// RESPONSIBILITY: Pure mapper between admin_profile_settings DB rows, domain, and DTOs (Rule 89).
// FLOW: AdminSettingsProfileReadRepository | AdminSettingsProfileService | AdminSettingsProfileWriteRepository -> AdminSettingsProfileMapper -> mapped output

import { Injectable } from '@nestjs/common';

import {
  ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY,
  ADMIN_SETTINGS_PROFILE_DEFAULT_TIMEZONE,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';

import type {
  AdminSettingsProfileDomain,
  AdminSettingsProfileLoginHistoryDomain,
  AdminSettingsProfileSessionDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';
import type { AdminSettingsProfileResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-response.dto.js';

export interface AdminProfileSessionDbRow {
  readonly id: string;
  readonly device: string;
  readonly browser: string | null;
  readonly location: string | null;
  readonly ip_address: string | null;
  readonly last_seen_at: Date | string;
  readonly started_at: Date | string | null;
}

export interface AdminProfileLoginHistoryDbRow {
  readonly id: string;
  readonly occurred_at: Date | string;
  readonly ip_address: string | null;
  readonly device: string | null;
  readonly browser: string | null;
  readonly location?: string | null;
  readonly status: string;
  readonly failure_reason: string | null;
}

export interface AdminSettingsProfileDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly library_name: string;
  readonly initials: string | null;
  readonly contact_email: string;
  readonly contact_phone: string;
  readonly business_timezone: string;
  readonly currency_code: string;
  readonly logo_url: string | null;
  readonly bio: string | null;
  readonly license_key: string | null;
  readonly saas_subscription_status: string | null;
  readonly saas_plan_id: string | null;
  readonly saas_subscription_id: string | null;
  readonly platform_config_default_id: string | null;
  readonly updated_at: Date | string;
}

@Injectable()
export class AdminSettingsProfileMapper {
  toDomain(row: AdminSettingsProfileDbRow): AdminSettingsProfileDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      libraryName: row.library_name,
      initials: row.initials,
      contactEmail: row.contact_email,
      contactPhone: row.contact_phone,
      businessTimezone: row.business_timezone ?? ADMIN_SETTINGS_PROFILE_DEFAULT_TIMEZONE,
      currencyCode: row.currency_code ?? ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY,
      logoUrl: row.logo_url,
      bio: row.bio,
      licenseKey: row.license_key,
      saasSubscriptionStatus: row.saas_subscription_status,
      saasPlanId: row.saas_plan_id,
      saasSubscriptionId: row.saas_subscription_id,
      platformConfigDefaultId: row.platform_config_default_id,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }

  toResponseDto(domain: AdminSettingsProfileDomain): AdminSettingsProfileResponseDto {
    return { ...domain };
  }

  toSessionDomain(row: AdminProfileSessionDbRow, currentSessionId?: string): AdminSettingsProfileSessionDomain {
    return {
      id: row.id,
      device: row.device,
      browser: row.browser,
      location: row.location,
      ipAddress: row.ip_address,
      lastSeenAt: row.last_seen_at instanceof Date ? row.last_seen_at.toISOString() : String(row.last_seen_at),
      startedAt: row.started_at ? (row.started_at instanceof Date ? row.started_at.toISOString() : String(row.started_at)) : null,
      current: Boolean(currentSessionId && row.id.toLowerCase() === currentSessionId.toLowerCase()),
    };
  }

  toLoginHistoryDomain(row: AdminProfileLoginHistoryDbRow): AdminSettingsProfileLoginHistoryDomain {
    return {
      id: row.id,
      occurredAt: row.occurred_at instanceof Date ? row.occurred_at.toISOString() : String(row.occurred_at),
      ipAddress: row.ip_address,
      device: row.device,
      browser: row.browser,
      location: row.location ?? null,
      status: row.status.toUpperCase() === 'SUCCESS' ? 'SUCCESS' : 'FAILED',
      failureReason: row.failure_reason,
    };
  }
}

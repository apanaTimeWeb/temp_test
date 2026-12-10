// RESPONSIBILITY: Pure mapper between admin_profile_settings DB rows, domain, and DTOs (Rule 89).
// FLOW: AdminSettingsProfileReadRepository | AdminSettingsProfileService | AdminSettingsProfileWriteRepository -> AdminSettingsProfileMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminSettingsProfileDomain } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';
import type { AdminSettingsProfileResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-response.dto.js';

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
      businessTimezone: row.business_timezone ?? 'Asia/Kolkata',
      currencyCode: row.currency_code ?? 'INR',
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
}

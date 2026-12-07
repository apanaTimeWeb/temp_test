// RESPONSIBILITY: Pure mapper between admin_profile_settings DB rows, domain, and DTOs (Rule 89).
// FLOW: Repository -> Mapper -> Service / Controller
import { Injectable } from '@nestjs/common';
import type { AdminSettingsProfileDomain } from '../profile-domain/admin-settings-profile.domain.ts';
import type { AdminSettingsProfileResponseDto } from '../profile-dto/admin-settings-profile-response.dto.ts';

export interface AdminSettingsProfileDbRow {
  readonly id: string;
  readonly gym_id: string;
  readonly library_name: string;
  readonly owner_name: string;
  readonly initials: string | null;
  readonly email: string;
  readonly phone: string;
  readonly address: string | null;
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
      gymId: row.gym_id,
      libraryName: row.library_name,
      ownerName: row.owner_name,
      initials: row.initials,
      email: row.email,
      phone: row.phone,
      address: row.address,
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

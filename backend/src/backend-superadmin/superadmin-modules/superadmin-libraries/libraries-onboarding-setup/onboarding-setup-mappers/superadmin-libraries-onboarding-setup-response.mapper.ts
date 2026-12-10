// RESPONSIBILITY: Maps OnboardingSetupDomainRecord into canonical response & RAG markdown (Rule 28, Rule 117).
// FLOW: SuperadminLibrariesOnboardingSetupOnboardingSaveService | SuperadminLibrariesOnboardingSetupOnboardingStateQueryService -> superadmin-libraries-onboarding-setup-response.mapper.ts -> mapped output

import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';
import type { SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-dto/superadmin-libraries-onboarding-setup-onboarding-state-response.dto.js';

export function mapOnboardingStateToResponseDto(
  record: OnboardingSetupDomainRecord,
  requestId: string,
  statusCode: number = 200,
): SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto {
  return Object.freeze({
    success: true as const,
    message: 'OK',
    data: record,
    requestId,
    statusCode,
  });
}

export function mapOnboardingStateToRagMarkdown(record: OnboardingSetupDomainRecord | null): string {
  if (!record) return '# Onboarding Setup\n\nNo active onboarding draft found.';
  return [
    '# Library Onboarding Setup',
    `- Current Step: ${record.currentStep} / 4`,
    `- Completed Steps: ${record.completedSteps.join(', ') || 'None'}`,
    `- Skipped: ${String(record.skipped)} | Completed: ${String(record.completed)}`,
  ].join('\n');
}

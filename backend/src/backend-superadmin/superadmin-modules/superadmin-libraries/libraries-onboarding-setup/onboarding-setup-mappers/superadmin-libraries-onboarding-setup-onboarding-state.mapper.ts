// RESPONSIBILITY: Map persistence to a pure validated draft, with explicit field whitelist.
// FLOW: services -> SuperadminLibrariesOnboardingSetupOnboardingStateMapper -> mapped output

import { SuperadminLibrariesOnboardingSetupOnboardingStateEntity } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-onboarding-state.entity.js';
import { validateDraft,type OnboardingDraft } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-domain/superadmin-libraries-onboarding-setup-onboarding-state.domain.js';

export class SuperadminLibrariesOnboardingSetupOnboardingStateMapper {
  public static toDomain(e:SuperadminLibrariesOnboardingSetupOnboardingStateEntity):OnboardingDraft {
    const d={id:e.id,libraryId:e.libraryId,createdById:e.createdById,libraryName:e.libraryName,address:e.address,city:e.city,gst:e.gst,seatCount:e.seatCount,seatPrefix:e.seatPrefix,shiftDraft:e.shiftDraft,planDraft:e.planDraft,workflowView:e.workflowView,revision:e.revision,createdAt:e.createdAt,updatedAt:e.updatedAt,deletedAt:e.deletedAt} as OnboardingDraft;
    validateDraft(d);
    return {...d,shiftDraft:d.shiftDraft.map(s=>({name:s.name,start:s.start,end:s.end})),planDraft:d.planDraft.map(p=>({name:p.name,days:p.days,priceMinor:p.priceMinor,currency:p.currency}))};
  }
  public static toEntity(d:OnboardingDraft):SuperadminLibrariesOnboardingSetupOnboardingStateEntity {
    validateDraft(d);return Object.assign(new SuperadminLibrariesOnboardingSetupOnboardingStateEntity(),this.toDomain(Object.assign(new SuperadminLibrariesOnboardingSetupOnboardingStateEntity(),d)));
  }
}

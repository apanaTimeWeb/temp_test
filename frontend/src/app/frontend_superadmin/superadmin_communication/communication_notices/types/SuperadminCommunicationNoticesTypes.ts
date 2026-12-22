// FLOW: Feature source -> superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesTypes.ts -> shared local type contract -> component/API/hook consumers.
/** Responsibility: Communication Notices types; owns only the notice resource contract. */
export type SuperadminCommunicationNoticeAudienceScope = 'ALL_LIBRARIES' | 'SPECIFIC_LIBRARIES';
export type SuperadminCommunicationNoticeTargetRole = 'ADMIN' | 'MANAGER';
export type SuperadminCommunicationNoticeDeliveryChannel = 'IN_APP' | 'WHATSAPP';

export interface SuperadminCommunicationTargetLibrary {
  id: string;
  name: string;
  code: string;
  city: string;
  status: string;
}

export interface SuperadminCommunicationNotice {
  id: string;
  title: string;
  message: string;
  validTill: string;
  postedBy: string;
  postedDate: string;
  status: 'Active' | 'Expired';
  targetLibrariesCount?: number;
  audienceScope?: SuperadminCommunicationNoticeAudienceScope;
  targetLibraryIds?: string[];
  targetRoles?: SuperadminCommunicationNoticeTargetRole[];
  deliveryChannels?: SuperadminCommunicationNoticeDeliveryChannel[];
}

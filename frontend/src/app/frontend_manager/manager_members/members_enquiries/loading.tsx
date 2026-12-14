import { ManagerMembersEnquiriesLoadingState } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_states/ManagerMembersEnquiriesLoadingState';

/** Feature-owned loading boundary for asynchronous page transitions. */
export default function ManagerFeatureLoading() {
  return <ManagerMembersEnquiriesLoadingState />;
}

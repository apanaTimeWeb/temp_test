import { ManagerMembersGroupAdmissionLoadingState } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_states/ManagerMembersGroupAdmissionLoadingState';

/** Feature-owned loading boundary for asynchronous page transitions. */
export default function ManagerFeatureLoading() {
  return <ManagerMembersGroupAdmissionLoadingState />;
}

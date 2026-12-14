import { ManagerMembersDirectoryLoadingState } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_states/ManagerMembersDirectoryLoadingState';

/** Feature-owned loading boundary for asynchronous page transitions. */
export default function ManagerFeatureLoading() {
  return <ManagerMembersDirectoryLoadingState />;
}

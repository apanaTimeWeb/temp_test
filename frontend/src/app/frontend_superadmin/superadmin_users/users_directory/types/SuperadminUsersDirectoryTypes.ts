// FLOW: Feature source -> superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes.ts -> shared local type contract -> component/API/hook consumers.
/** Responsibility: Superadmin Users Types; defines module-owned type contracts for the named data boundary. */
import type { SuperadminUsersRole, SuperadminUsersStatus } from '@/app/frontend_superadmin/superadmin_users/users_directory/constants/SuperadminUsersDirectoryConstants';
import type { SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import type { SemanticColumnDef as ColDef } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectorySemanticTableTypes';

export interface SuperadminUserData extends SuperadminUsersFormValues {
  name: string;
  username: string;
  email: string;
  role: SuperadminUsersRole;
  branch: string;
  twoFactor: boolean;
  id: string;
  status: SuperadminUsersStatus;
  lastLogin: string;
  phone?: string;
}

export type SuperadminUserFormData = SuperadminUsersFormValues;
export type { SuperadminUsersRole, SuperadminUsersStatus };

export interface SuperadminUsersContentProps {
  users: SuperadminUserData[];
  userCols: ColDef<SuperadminUserData>[];
}

export interface SuperadminUsersModalProps {
  showModal: boolean;
  editUser: SuperadminUserData | null;
  onClose: () => void;
  handleSave: (values: SuperadminUsersFormValues) => void;
}

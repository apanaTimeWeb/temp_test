// RESPONSIBILITY: Manage users directory create/update/status mutations with idempotency keys and rollback.
// DATA FLOW: useSuperadminUsersDirectoryData -> useSuperadminUsersDirectoryMutations -> API -> backend controller.
import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  createDirectoryUser,
  updateDirectoryUser,
  updateDirectoryUserStatus,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api';
import type { SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import type { SuperadminUserData, SuperadminUsersStatus } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';

interface UseDirectoryMutationsParams {
  users: SuperadminUserData[];
  setUsers: Dispatch<SetStateAction<SuperadminUserData[]>>;
  refetch: () => Promise<void>;
  showToast: (msg: string) => void;
}

export function useSuperadminUsersDirectoryMutations({ users, setUsers, refetch, showToast }: UseDirectoryMutationsParams) {
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intentKey: string) => {
    if (!idempotencyKeysRef.current[intentKey]) {
      idempotencyKeysRef.current[intentKey] = createIdempotencyKey();
    }
    return idempotencyKeysRef.current[intentKey];
  }, []);

  const clearKey = useCallback((intentKey: string) => {
    delete idempotencyKeysRef.current[intentKey];
  }, []);

  const saveUser = useCallback(
    (formData: SuperadminUsersFormValues, editUser: SuperadminUserData | null, onDone: () => void) => {
      if (editUser) {
        const intentKey = `update:${editUser.id}`;
        const previousUsers = users;
        setUsers((prev) => prev.map((u) => (u.id === editUser.id ? { ...u, ...formData } : u)));
        void updateDirectoryUser(
          editUser.id,
          {
            name: formData.name,
            username: formData.username,
            email: formData.email,
            role: formData.role,
            branch: formData.branch,
            twoFactor: Boolean(formData.twoFactor ?? false),
          },
          getKey(intentKey),
        )
          .then((res) => {
            if (!res.success) {
              setUsers(previousUsers);
              toast.error(res.message || 'Failed to update user', { id: 'superadmin:superadmin_users:users_directory:update_error' });
              return;
            }
            clearKey(intentKey);
            showToast(`User ${formData.name} updated successfully!`);
          })
          .catch((err) => {
            setUsers(previousUsers);
            toast.error(err instanceof Error ? err.message : 'Failed to update user', { id: 'superadmin:superadmin_users:users_directory:update_error' });
          });
        onDone();
        return;
      }

      const intentKey = `create:${formData.email}`;
      const tempId = `usr-${Date.now()}`;
      const username = formData.username || formData.email.split('@')[0];
      const branch = formData.branch || 'Headquarters Central';
      const newUser: SuperadminUserData = {
        id: tempId,
        name: formData.name,
        username,
        email: formData.email,
        role: formData.role,
        ...(formData.libraryId ? { libraryId: formData.libraryId } : {}),
        branch,
        twoFactor: formData.twoFactor ?? false,
        status: 'Active',
        lastLogin: 'Never',
        phone: '',
      };
      setUsers((prev) => [newUser, ...prev]);
      void createDirectoryUser(
        {
          name: formData.name,
          username,
          email: formData.email,
          role: formData.role,
          ...(formData.libraryId ? { libraryId: formData.libraryId } : {}),
          branch,
          twoFactor: Boolean(formData.twoFactor ?? false),
          ...(formData.password ? { password: formData.password } : {}),
        },
        getKey(intentKey),
      )
        .then((res) => {
          if (!res.success) {
            setUsers((prev) => prev.filter((u) => u.id !== tempId));
            toast.error(res.message || 'Failed to create user', { id: 'superadmin:superadmin_users:users_directory:create_error' });
            return;
          }
          clearKey(intentKey);
          showToast(`User invitation created and sent to ${formData.email}!`);
          return refetch();
        })
        .catch((err) => {
          setUsers((prev) => prev.filter((u) => u.id !== tempId));
          toast.error(err instanceof Error ? err.message : 'Failed to create user', { id: 'superadmin:superadmin_users:users_directory:create_error' });
        });
      onDone();
    },
    [clearKey, getKey, refetch, setUsers, showToast, users],
  );

  const toggleUserStatus = useCallback(
    (id: string, current: SuperadminUsersStatus) => {
      const nextStatus: SuperadminUsersStatus = current === 'Active' ? 'Suspended' : 'Active';
      const intentKey = `status:${id}:${nextStatus}`;
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: nextStatus } : u)));
      void updateDirectoryUserStatus(id, nextStatus, getKey(intentKey))
        .then((res) => {
          if (!res.success) {
            setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: current } : u)));
            toast.error(res.message || 'Failed to update account status', { id: 'superadmin:superadmin_users:users_directory:status_error' });
            return;
          }
          clearKey(intentKey);
          showToast(`Account status updated to ${nextStatus}.`);
        })
        .catch((err) => {
          setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: current } : u)));
          toast.error(err instanceof Error ? err.message : 'Failed to update account status', { id: 'superadmin:superadmin_users:users_directory:status_error' });
        });
    },
    [clearKey, getKey, setUsers, showToast],
  );

  return { saveUser, toggleUserStatus };
}

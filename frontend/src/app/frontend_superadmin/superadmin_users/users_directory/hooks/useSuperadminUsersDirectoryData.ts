// RESPONSIBILITY: Manage users directory live API loading, create/update/status mutations, and error rollback.
// DATA FLOW: SuperadminUsersDirectoryPageClient -> useSuperadminUsersDirectoryData -> API -> backend controller.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import {
  fetchUsersDirectory,
  createDirectoryUser,
  updateDirectoryUser,
  updateDirectoryUserStatus,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api';
import { SUPERADMIN_USERS_INITIAL_USERS } from '@/app/frontend_superadmin/superadmin_users/users_directory/mocks/fixtures/SuperadminUsersDirectoryMockFixtures';
import type { SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import type { SuperadminUserData, SuperadminUsersStatus } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';

export function useSuperadminUsersDirectoryData(showToast: (msg: string) => void) {
  const [users, setUsers] = useState<SuperadminUserData[]>(() =>
    isFrontendDemoModeEnabled() ? SUPERADMIN_USERS_INITIAL_USERS : [],
  );

  // Effect contract: load live users directory on mount; cleanup prevents stale state updates.
  useEffect(() => {
    let active = true;
    void fetchUsersDirectory()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          if (!isFrontendDemoModeEnabled()) {
            toast.error(res.message || 'Failed to load users directory', {
              id: 'superadmin:superadmin_users:users_directory:load_error',
            });
          }
          return;
        }
        const items = extractSuperadminArray(res);
        if (items) setUsers(items as SuperadminUserData[]);
      })
      .catch((err) => {
        if (active && !isFrontendDemoModeEnabled()) {
          toast.error(err instanceof Error ? err.message : 'Failed to load users directory', {
            id: 'superadmin:superadmin_users:users_directory:load_error',
          });
        }
      });
    return () => { active = false; };
  }, []);

  const saveUser = useCallback(
    (formData: SuperadminUsersFormValues, editUser: SuperadminUserData | null, onDone: () => void) => {
      if (editUser) {
        const previousUsers = users;
        setUsers((prev) => prev.map((u) => (u.id === editUser.id ? { ...u, ...formData } : u)));
        void updateDirectoryUser(editUser.id, {
          name: formData.name,
          username: formData.username,
          email: formData.email,
          role: formData.role,
          branch: formData.branch,
          twoFactor: Boolean(formData.twoFactor ?? false),
        })
          .then((res) => {
            if (!res.success) {
              setUsers(previousUsers);
              toast.error(res.message || 'Failed to update user', { id: 'superadmin:superadmin_users:users_directory:update_error' });
              return;
            }
            showToast(`User ${formData.name} updated successfully!`);
          })
          .catch((err) => {
            setUsers(previousUsers);
            toast.error(err instanceof Error ? err.message : 'Failed to update user', { id: 'superadmin:superadmin_users:users_directory:update_error' });
          });
        onDone();
        return;
      }

      const tempId = `usr-${Date.now()}`;
      const newUser: SuperadminUserData = {
        id: tempId,
        name: formData.name,
        username: formData.username || formData.email.split('@')[0],
        email: formData.email,
        role: formData.role,
        ...(formData.libraryId ? { libraryId: formData.libraryId } : {}),
        branch: formData.branch || 'Headquarters Central',
        twoFactor: formData.twoFactor ?? false,
        status: 'Active',
        lastLogin: 'Never',
        phone: '',
      };
      setUsers((prev) => [newUser, ...prev]);
      void createDirectoryUser({
        name: formData.name,
        username: formData.username || formData.email.split('@')[0],
        email: formData.email,
        role: formData.role,
        ...(formData.libraryId ? { libraryId: formData.libraryId } : {}),
        branch: formData.branch || 'Headquarters Central',
        twoFactor: Boolean(formData.twoFactor ?? false),
        ...(formData.password ? { password: formData.password } : {}),
      })
        .then((res) => {
          if (!res.success) {
            setUsers((prev) => prev.filter((u) => u.id !== tempId));
            toast.error(res.message || 'Failed to create user', { id: 'superadmin:superadmin_users:users_directory:create_error' });
            return;
          }
          showToast(`User invitation created and sent to ${formData.email}!`);
          return fetchUsersDirectory().then((listRes) => {
            if (!listRes.success) return;
            const items = extractSuperadminArray(listRes);
            if (items) setUsers(items as SuperadminUserData[]);
          });
        })
        .catch((err) => {
          setUsers((prev) => prev.filter((u) => u.id !== tempId));
          toast.error(err instanceof Error ? err.message : 'Failed to create user', { id: 'superadmin:superadmin_users:users_directory:create_error' });
        });
      onDone();
    },
    [showToast, users],
  );

  const toggleUserStatus = useCallback(
    (id: string, current: SuperadminUsersStatus) => {
      const nextStatus: SuperadminUsersStatus = current === 'Active' ? 'Suspended' : 'Active';
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: nextStatus } : u)));
      void updateDirectoryUserStatus(id, nextStatus)
        .then((res) => {
          if (!res.success) {
            setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: current } : u)));
            toast.error(res.message || 'Failed to update account status', { id: 'superadmin:superadmin_users:users_directory:status_error' });
            return;
          }
          showToast(`Account status updated to ${nextStatus}.`);
        })
        .catch((err) => {
          setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: current } : u)));
          toast.error(err instanceof Error ? err.message : 'Failed to update account status', { id: 'superadmin:superadmin_users:users_directory:status_error' });
        });
    },
    [showToast],
  );

  return { users, saveUser, toggleUserStatus };
}

// RESPONSIBILITY: Manage users directory live API loading and compose mutation handlers.
// DATA FLOW: SuperadminUsersDirectoryPageClient -> useSuperadminUsersDirectoryData -> API -> backend controller.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchUsersDirectory } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api';
import { useSuperadminUsersDirectoryMutations } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectoryMutations';
import type { SuperadminUserData } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';

export function useSuperadminUsersDirectoryData(showToast: (msg: string) => void) {
  const [users, setUsers] = useState<SuperadminUserData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadUsers = useCallback(async (isMounted?: () => boolean) => {
    setIsLoading(true);
    setIsError(false);
    setErrorMessage(null);
    try {
      const res = await fetchUsersDirectory();
      if (isMounted && !isMounted()) return;
      const items = extractSuperadminArray(res);
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        const msg = (res as { message?: string }).message || 'Failed to load users directory';
        setIsError(true);
        setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin:superadmin_users:users_directory:load_error' });
        return;
      }
      if (!items) {
        const msg = (res as { message?: string } | null)?.message || 'Failed to load users directory';
        setIsError(true);
        setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin:superadmin_users:users_directory:load_error' });
        return;
      }
      setUsers(items as SuperadminUserData[]);
    } catch (err) {
      if (isMounted && !isMounted()) return;
      const msg = err instanceof Error ? err.message : 'Failed to load users directory';
      setIsError(true);
      setErrorMessage(msg);
      toast.error(msg, { id: 'superadmin:superadmin_users:users_directory:load_error' });
    } finally {
      if (!isMounted || isMounted()) {
        setIsLoading(false);
      }
    }
  }, []);

  // Effect contract: load live users directory on mount; cleanup prevents stale state updates.
  useEffect(() => {
    let active = true;
    void loadUsers(() => active);
    return () => { active = false; };
  }, [loadUsers]);

  const refetch = useCallback(() => loadUsers(), [loadUsers]);
  const { saveUser, toggleUserStatus } = useSuperadminUsersDirectoryMutations({
    users,
    setUsers,
    refetch,
    showToast,
  });

  return { users, isLoading, isError, errorMessage, refetch, saveUser, toggleUserStatus };
}

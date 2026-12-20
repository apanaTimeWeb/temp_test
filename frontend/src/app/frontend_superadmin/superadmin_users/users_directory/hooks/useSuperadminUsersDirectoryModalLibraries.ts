'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchUsersDirectoryLibraries } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api';
import { SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.query_keys';
import type { ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

export interface DirectoryLibraryOption {
  id: string;
  name: string;
  code?: string;
  city?: string;
}

export function useSuperadminUsersDirectoryModalLibraries(enabled: boolean) {
  const [librarySearch, setLibrarySearch] = useState('');
  const [librarySearchDebounced, setLibrarySearchDebounced] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setLibrarySearchDebounced(librarySearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [librarySearch]);

  const libsQuery = useQuery({
    queryKey: SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS.list({
      kind: 'libraries',
      search: librarySearchDebounced,
    }),
    queryFn: () => fetchUsersDirectoryLibraries(librarySearchDebounced),
    enabled,
    staleTime: 60000,
  });

  const libraries = useMemo<DirectoryLibraryOption[]>(() => libsQuery.data ?? [], [libsQuery.data]);

  const libraryOptions = useMemo<ComboboxOption[]>(
    () =>
      libraries.map((lib) => ({
        value: lib.id,
        label: lib.name,
        subLabel: lib.code ? `${lib.code} · ${lib.city}` : lib.city,
      })),
    [libraries],
  );

  const resetLibrarySearch = () => {
    setLibrarySearch('');
    setLibrarySearchDebounced('');
  };

  return {
    libraries,
    librariesLoading: libsQuery.isLoading || libsQuery.isFetching,
    librarySearch,
    setLibrarySearch,
    libraryOptions,
    resetLibrarySearch,
  };
}

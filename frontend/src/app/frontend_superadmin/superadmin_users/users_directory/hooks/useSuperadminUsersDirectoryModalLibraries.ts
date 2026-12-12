'use client';

import { useEffect, useMemo, useState } from 'react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchUsersDirectoryLibraries } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api';
import type { ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

export interface DirectoryLibraryOption {
  id: string;
  name: string;
  code?: string;
  city?: string;
}

export function useSuperadminUsersDirectoryModalLibraries(enabled: boolean) {
  const [libraries, setLibraries] = useState<DirectoryLibraryOption[]>([]);
  const [librariesLoading, setLibrariesLoading] = useState(false);
  const [librarySearch, setLibrarySearch] = useState('');
  const [librarySearchDebounced, setLibrarySearchDebounced] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setLibrarySearchDebounced(librarySearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [librarySearch]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setLibrariesLoading(true);
    void fetchUsersDirectoryLibraries(librarySearchDebounced)
      .then((res) => {
        if (!active) return;
        const items = (extractSuperadminArray(res) ?? []) as Array<{ id?: string; name?: string; code?: string; city?: string }>;
        setLibraries(
          items
            .filter((item): item is DirectoryLibraryOption => Boolean(item?.id && item?.name))
            .map((item) => ({ id: item.id, name: item.name, code: item.code, city: item.city })),
        );
      })
      .catch(() => {
        if (active) setLibraries([]);
      })
      .finally(() => {
        if (active) setLibrariesLoading(false);
      });
    return () => { active = false; };
  }, [enabled, librarySearchDebounced]);

  const libraryOptions = useMemo<ComboboxOption[]>(() =>
    libraries.map((lib) => ({
      value: lib.id,
      label: lib.name,
      subLabel: lib.code ? `${lib.code} · ${lib.city}` : lib.city,
    })), [libraries]);

  const resetLibrarySearch = () => {
    setLibrarySearch('');
    setLibrarySearchDebounced('');
  };

  return {
    libraries,
    librariesLoading,
    librarySearch,
    setLibrarySearch,
    libraryOptions,
    resetLibrarySearch,
  };
}

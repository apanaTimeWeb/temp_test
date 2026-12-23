// RESPONSIBILITY: Own form state, library option mapping, and validation/submit logic for SuperadminBranchesOverviewCreateModal.
// DATA FLOW: SuperadminBranchesOverviewCreateModal -> useSuperadminBranchesCreateModalForm -> onSubmit prop.
'use client';

import { useState, useEffect, useMemo, type FormEvent } from 'react';
import type { ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import type { SuperadminBranchRecord, SuperadminLibraryOption } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import {
  isValidBranchWeeklyHolidays,
  isValidBranchWorkingHours,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_schedule_utils';

interface UseSuperadminBranchesCreateModalFormParams {
  availableLibraries: SuperadminLibraryOption[];
  existingCodes: string[];
  onSubmit: (data: Omit<SuperadminBranchRecord, 'id' | 'createdAt' | 'status'>) => Promise<{ success: boolean; error?: string }> | { success: boolean; error?: string };
  onClose: () => void;
}

/**
 * @description Manages field states, quota checks, and submit validation for branch creation modal.
 */
export function useSuperadminBranchesCreateModalForm({
  availableLibraries,
  existingCodes,
  onSubmit,
  onClose,
}: UseSuperadminBranchesCreateModalFormParams) {
  const [libraryId, setLibraryId] = useState(availableLibraries[0]?.id || '');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Uttar Pradesh');
  const [address, setAddress] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [managerName, setManagerName] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [managerPhone, setManagerPhone] = useState('');
  const [capacity, setCapacity] = useState(120);
  const [workingHours, setWorkingHours] = useState('06:00 AM - 10:00 PM');
  const [weeklyHolidays, setWeeklyHolidays] = useState('Sunday');
  const [errorMsg, setErrorMsg] = useState('');

  const libraryOptions = useMemo<ComboboxOption[]>(
    () => availableLibraries.map((lib) => ({
      value: lib.id,
      label: lib.name,
      subLabel: `Plan: ${lib.planName ?? lib.planTier ?? '—'} · Branches: ${lib.currentBranchCount}/${lib.branchLimit === null ? '∞' : lib.maxBranchesAllowed}`,
    })),
    [availableLibraries],
  );

  useEffect(() => {
    if (availableLibraries.length > 0 && !availableLibraries.some((l) => l.id === libraryId)) {
      setLibraryId(availableLibraries[0].id);
    }
  }, [availableLibraries, libraryId]);

  const parentLib = availableLibraries.find((l) => l.id === libraryId) || availableLibraries[0];
  const isLimitReached = parentLib
    ? parentLib.branchLimit !== null && parentLib.currentBranchCount >= parentLib.maxBranchesAllowed
    : false;

  const handleLibraryChange = (selectedId: string) => {
    setLibraryId(selectedId);
  };

  const handleCityChange = (cityName: string) => {
    setCity(cityName);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (name.trim().length < 3 || city.trim().length < 2 || !managerName.trim()) {
      setErrorMsg('Branch Name (min 3 chars), City (min 2 chars) and Manager Name are required.');
      return;
    }
    const normalizedCode = code.trim().toUpperCase();
    if (normalizedCode && !/^[A-Z0-9_-]{2,12}$/.test(normalizedCode)) {
      setErrorMsg('Branch Code must be 2–12 characters using A-Z, 0-9, _ or -.');
      return;
    }
    if ((address.trim() || `${city.trim()} Central Premises`).length < 5) {
      setErrorMsg('Address must be at least 5 characters.');
      return;
    }
    if (normalizedCode && existingCodes.includes(normalizedCode)) {
      setErrorMsg(`Branch code "${normalizedCode}" already exists! Codes must be globally unique across all libraries.`);
      return;
    }
    if (isLimitReached) {
      setErrorMsg(`Cannot create branch: Library ${parentLib?.name} has reached its plan quota (${parentLib?.maxBranchesAllowed} branches). Upgrade plan first.`);
      return;
    }
    const resolvedPhone = phone.trim().length >= 10 ? phone.trim() : '+91 98765 00000';
    const rawManagerPhone = managerPhone.trim();
    if (rawManagerPhone.length > 0 && rawManagerPhone !== '+91' && rawManagerPhone.length < 10) {
      setErrorMsg('Manager Phone must be at least 10 characters.');
      return;
    }
    const resolvedManagerPhone = rawManagerPhone.length >= 10 ? rawManagerPhone : resolvedPhone;
    const normalizedWorkingHours = workingHours.trim();
    const normalizedWeeklyHolidays = weeklyHolidays.trim() || 'None';
    if (!isValidBranchWorkingHours(normalizedWorkingHours)) {
      setErrorMsg('Working Hours must be 24x7 or a valid time range (e.g. 06:00 AM - 10:00 PM) with different start and end times.');
      return;
    }
    if (!isValidBranchWeeklyHolidays(normalizedWeeklyHolidays)) {
      setErrorMsg('Weekly Holidays must be "None" or 1–6 unique weekday names.');
      return;
    }

    const emailSlug = normalizedCode ? normalizedCode.toLowerCase() : name.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'branch';
    const derivedModules: Record<string, boolean> = {};
    for (const m of parentLib?.managerModules?.enabled ?? []) {
      derivedModules[m.domain] = true;
    }
    const res = await onSubmit({
      libraryId,
      libraryName: parentLib?.name || 'Central Library',
      code: normalizedCode,
      name: name.trim(),
      city: city.trim(),
      state: state.trim(),
      address: address.trim() || `${city.trim()} Central Premises`,
      pinCode: pinCode.trim() || '201301',
      phone: resolvedPhone,
      email: email.trim() || `branch.${emailSlug}@libraryos.io`,
      managerName: managerName.trim(),
      managerEmail: managerEmail.trim() || `manager.${emailSlug}@libraryos.io`,
      managerPhone: resolvedManagerPhone,
      adminName: 'Organization Admin',
      adminEmail: 'admin@libraryos.io',
      openingDate: new Date().toISOString().split('T')[0],
      workingHours: normalizedWorkingHours,
      weeklyHolidays: normalizedWeeklyHolidays,
      capacity,
      activeMembers: 0,
      physicalBooks: 0,
      outstandingBooks: 0,
      memberDues: 0,
      cashBalance: 5000,
      plan: parentLib?.planName ?? parentLib?.planTier ?? 'Starter',
      allowedModules: Object.keys(derivedModules).length > 0 ? derivedModules : { dashboard: true },
    });

    if (!res.success) setErrorMsg(res.error || 'Failed to create branch');
    else onClose();
  };

  return {
    libraryId, libraryOptions, parentLib, isLimitReached, errorMsg,
    code, setCode, name, setName, city, state, setState, address, setAddress,
    pinCode, setPinCode, phone, setPhone, email, setEmail,
    managerName, setManagerName, managerEmail, setManagerEmail, managerPhone, setManagerPhone,
    capacity, setCapacity, workingHours, setWorkingHours, weeklyHolidays, setWeeklyHolidays,
    handleLibraryChange, handleCityChange, handleSubmit,
  };
}

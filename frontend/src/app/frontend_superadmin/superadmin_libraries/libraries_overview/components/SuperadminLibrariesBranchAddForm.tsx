'use client';

import React, { useState } from 'react';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';

interface SuperadminLibrariesBranchAddFormProps {
  libraryLocation: string;
  defaultPhone: string;
  defaultEmail: string;
  totalExistingBranches: number;
  onCancel: () => void;
  onSubmit: (branch: Omit<SuperadminBranchRecord, 'id'>) => void;
}

const INPUT_CLS =
  'w-full px-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring';
const LABEL_CLS = 'block text-xs font-semibold text-text-secondary mb-1';

export default function SuperadminLibrariesBranchAddForm({
  libraryLocation,
  defaultPhone,
  defaultEmail,
  totalExistingBranches,
  onCancel,
  onSubmit,
}: SuperadminLibrariesBranchAddFormProps) {
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [city, setCity] = useState(libraryLocation || '');
  const [address, setAddress] = useState('');
  const [seats, setSeats] = useState(100);
  const [shifts, setShifts] = useState(3);
  const [managerName, setManagerName] = useState('');
  const [managerPhone, setManagerPhone] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim()) {
      setFormError('Please enter a branch name.');
      return;
    }
    onSubmit({
      name: branchName.trim(),
      code: branchCode.trim() || `BR-0${totalExistingBranches + 1}`,
      city: city.trim() || libraryLocation,
      address: address.trim() || `${city} Campus`,
      seats: Number(seats) || 100,
      shifts: Number(shifts) || 3,
      managerName: managerName.trim() || 'Assigned by Admin',
      managerPhone: managerPhone.trim() || defaultPhone,
      managerEmail: managerEmail.trim() || defaultEmail,
      status: 'Active',
    });
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-border bg-card p-4 space-y-3.5 motion-safe:animate-in fade-in motion-safe:duration-150">
      <div className="flex items-center justify-between pb-2 border-b border-border">
        <h4 className="text-xs font-bold uppercase tracking-wider text-primary-text">New Branch Details</h4>
        <button
          type="button"
          onClick={onCancel}
          className="text-text-secondary hover:text-text-primary text-xs cursor-pointer"
        >
          Cancel
        </button>
      </div>

      {formError && (
        <p className="text-xs text-danger-text bg-danger-bg border border-border p-2 rounded-lg">{formError}</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={LABEL_CLS}>Branch Name *</label>
          <input maxLength={100}
            type="text"
            required
            placeholder="e.g. Gomti Nagar Branch"
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Branch Code / Tag</label>
          <input maxLength={30}
            type="text"
            placeholder="e.g. GN-02"
            value={branchCode}
            onChange={(e) => setBranchCode(e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>City</label>
          <input maxLength={100}
            type="text"
            placeholder="e.g. Lucknow"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Street Address</label>
          <input maxLength={250}
            type="text"
            placeholder="e.g. Sector 4, Main Market"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Seat Capacity</label>
          <input
            type="number"
            min="10"
            max="2000"
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Daily Shifts</label>
          <input
            type="number"
            min="1"
            max="6"
            value={shifts}
            onChange={(e) => setShifts(Number(e.target.value))}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Assigned Branch Manager</label>
          <input maxLength={100}
            type="text"
            placeholder="e.g. Priya Sharma"
            value={managerName}
            onChange={(e) => setManagerName(e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Manager Phone</label>
          <input maxLength={15}
            type="tel"
            inputMode="tel"
            pattern="^[0-9+\-\s()]{7,15}$"
            placeholder="e.g. +91 98765 43210"
            value={managerPhone}
            onChange={(e) => setManagerPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
            className={INPUT_CLS}
          />
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 text-xs rounded-lg border border-border bg-surface text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-1.5 text-xs font-bold rounded-lg bg-primary hover:bg-primary-hover text-on-primary shadow-card cursor-pointer"
        >
          Provision Branch
        </button>
      </div>
    </form>
  );
}

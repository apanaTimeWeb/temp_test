'use client';

import React from 'react';
import { Building2, User, Phone, Mail } from 'lucide-react';

interface SuperadminSupportTicketsCreateContactFieldsProps {
  tenant: string;
  setTenant: (v: string) => void;
  contact: string;
  setContact: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  errors: Record<string, string>;
}

export default function SuperadminSupportTicketsCreateContactFields({
  tenant,
  setTenant,
  contact,
  setContact,
  phone,
  setPhone,
  email,
  setEmail,
  errors,
}: SuperadminSupportTicketsCreateContactFieldsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {/* Tenant/Library */}
      <div>
        <label htmlFor="support-ticket-tenant" className="block text-xs font-semibold text-text-secondary mb-1.5 flex items-center gap-1.5">
          <Building2 size={13} className="text-primary-text" />
          <span>Library / Tenant Name</span>
          <span className="text-danger-text">*</span>
        </label>
        <input
          id="support-ticket-tenant"
          maxLength={100}
          type="text"
          placeholder="e.g. Apex Central Library"
          value={tenant}
          aria-invalid={Boolean(errors.tenant)}
          aria-describedby={errors.tenant ? 'support-ticket-tenant-error' : undefined}
          onChange={(e) => setTenant(e.target.value)}
          className={`w-full rounded-xl border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none motion-safe:transition-all ${
            errors.tenant ? 'border-danger-border focus:border-danger-border' : 'border-border focus:border-border-focus'
          }`}
        />
        {errors.tenant && <p id="support-ticket-tenant-error" role="alert" className="text-xs text-danger-text mt-1">{errors.tenant}</p>}
      </div>

      {/* Contact Person */}
      <div>
        <label className="block text-xs font-semibold text-text-secondary mb-1.5 flex items-center gap-1.5">
          <User size={13} className="text-primary-text" />
          <span>Contact Person (Optional)</span>
        </label>
        <input
          maxLength={100}
          type="text"
          placeholder="e.g. Anil Kumar (Admin)"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none motion-safe:transition-all"
        />
      </div>

      {/* Phone */}
      <div>
        <label className="block text-xs font-semibold text-text-secondary mb-1.5 flex items-center gap-1.5">
          <Phone size={13} className="text-primary-text" />
          <span>Phone / WhatsApp</span>
        </label>
        <input
          maxLength={24}
          type="tel"
          inputMode="tel"
          pattern="^[0-9+\-\s()]{7,24}$"
          placeholder="+91 98765 43210"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
          className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none motion-safe:transition-all"
        />
      </div>

      {/* Email */}
      <div>
        <label className="block text-xs font-semibold text-text-secondary mb-1.5 flex items-center gap-1.5">
          <Mail size={13} className="text-primary-text" />
          <span>Email Address</span>
        </label>
        <input
          maxLength={254}
          type="email"
          placeholder="owner@library.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none motion-safe:transition-all"
        />
      </div>
    </div>
  );
}

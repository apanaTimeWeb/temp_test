'use client';

import React from 'react';
import { Shield, Smartphone, Laptop } from 'lucide-react';
import {
  SuperadminLibrariesProfileConfigurationCard as Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCard';

export default function SuperadminLibrariesProfileDevicesCard() {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-bg border border-border text-success-text shrink-0">
              <Shield size={18} />
            </div>
            <div>
              <CardTitle>Two-Factor Authentication & Devices</CardTitle>
              <CardDescription>Multi-factor authentication security status and active device telemetry.</CardDescription>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text">
            <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
            Enforced
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start gap-3.5 p-4 rounded-xl border border-border bg-surface">
            <div className="p-2.5 rounded-lg bg-primary-subtle text-primary-text shrink-0 mt-0.5">
              <Smartphone size={18} />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-text-primary">Authenticator App (TOTP)</h4>
              <p className="text-xs text-text-secondary">
                Google Authenticator or compatible RFC 6238 app configured for step-up verification.
              </p>
              <span className="inline-block mt-1 text-xs font-medium text-success-text bg-success-bg px-2 py-0.5 rounded border border-border">
                Primary 2FA Method
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3.5 p-4 rounded-xl border border-border bg-surface">
            <div className="p-2.5 rounded-lg bg-primary-subtle text-primary-text shrink-0 mt-0.5">
              <Laptop size={18} />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-text-primary">Current Active Device</h4>
              <p className="text-xs text-text-secondary">
                Desktop Browser • Secure TLS 1.3 Session • IP Verification Active
              </p>
              <span className="inline-block mt-1 text-xs font-medium text-primary-text bg-primary-subtle px-2 py-0.5 rounded border border-border">
                Current Device
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

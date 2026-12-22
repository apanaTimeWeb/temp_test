'use client';

import { useTranslations } from 'next-intl';
import React from 'react';

export function ManagerAssetsRegisterLoadingState(): React.JSX.Element {
  const tUi = useTranslations('manager.manager_assets_register.ui');

  return (
    <div
      className="space-y-6 p-4 sm:p-6 motion-safe:animate-pulse"
      role="status"
      aria-label={tUi('loading_aria')}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-lg bg-surface-highlight" />
          <div className="h-4 w-72 rounded-md bg-surface-highlight" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-11 w-28 rounded-xl bg-surface-highlight" />
          <div className="h-11 w-32 rounded-xl bg-surface-highlight" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="h-24 rounded-2xl border border-border bg-card p-5" />
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="h-11 w-full rounded-xl bg-surface-highlight" />
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="h-14 w-full rounded-xl bg-surface-highlight" />
        ))}
      </div>
    </div>
  );
}

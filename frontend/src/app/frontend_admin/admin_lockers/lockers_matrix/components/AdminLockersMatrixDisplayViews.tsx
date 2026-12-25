'use client';

import { ADMIN_LOCKER_MATRIX_STATUS_CLASS } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixDetailModal';
import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/types/AdminLockersMatrixTypes';
import { displayValue } from '@/lib/display_value';
import { KeyRound, Unlock, User, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';

function maskPhone(phone?: string): string {
  if (!phone) return '—';
  const digits = phone.replace(/\s+/g, '');
  if (digits.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

interface AdminLockersMatrixDisplayViewsProps {
  viewMode: 'grid' | 'table';
  visibleLockers: readonly AdminLockersLockerMatrixViewModel[];
  selectedBranchName?: string;
  onSelectLocker: (locker: AdminLockersLockerMatrixViewModel) => void;
}

export function AdminLockersMatrixDisplayViews({
  viewMode,
  visibleLockers,
  selectedBranchName,
  onSelectLocker,
}: AdminLockersMatrixDisplayViewsProps) {
  const t = useTranslations('ADMIN_LOCKERS');
  const getLabel = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0]) ? t(key as Parameters<typeof t>[0]) : fallback;

  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {visibleLockers.map((locker) => {
          const isFree = locker.status === 'free';
          const isOccupied = locker.status === 'occupied';
          const isMaintenance = locker.status === 'maintenance';
          const cardClasses = isFree
            ? 'border-success bg-success-bg text-success-text hover:border-border-focus motion-safe:hover:scale-[1.02]'
            : isOccupied
              ? 'border-danger bg-danger-bg text-danger-text hover:border-border-focus motion-safe:hover:scale-[1.02]'
              : 'border-warning bg-warning-bg text-warning-text hover:border-border-focus motion-safe:hover:scale-[1.02]';

          return (
            <button
              key={locker.uuid ?? locker.id}
              type="button"
              data-testid={`admin_lockers-locker-${locker.id}`}
              className={`group relative flex flex-col justify-between rounded-xl border p-3.5 text-left motion-safe:transition-all motion-safe:duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer shadow-card ${cardClasses}`}
              onClick={() => onSelectLocker(locker)}
              title={`Locker #${locker.id} — Click to inspect or manage allocation`}
              aria-label={`${t('locker')} ${locker.id}, ${t(
                isFree ? 'statusFree' : isOccupied ? 'statusOccupied' : isMaintenance ? 'statusMaintenance' : 'statusUnknown',
              )}`}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <div className="flex items-center gap-1.5 font-bold font-mono text-sm text-text-primary">
                  <KeyRound size={13} className="shrink-0 opacity-80" aria-hidden="true" />
                  <span>#{locker.id}</span>
                </div>
                <span className={`h-2 w-2 rounded-full ${isFree ? 'bg-success-text' : isOccupied ? 'bg-danger-text' : 'bg-warning-text'}`} />
              </div>

              <div className="mt-3 min-w-0">
                {isOccupied ? (
                  <div>
                    <p className="text-xs font-bold text-text-primary truncate flex items-center gap-1">
                      <User size={11} className="text-primary-text shrink-0" aria-hidden="true" />
                      <span className="truncate">{locker.student}</span>
                    </p>
                    <p className="text-xs text-text-secondary font-mono mt-0.5 truncate">{displayValue(locker.smartId)}</p>
                  </div>
                ) : isFree ? (
                  <div>
                    <p className="text-xs font-semibold text-success-text flex items-center gap-1">
                      <Unlock size={11} aria-hidden="true" />
                      <span>{getLabel('lockerVacantLabel', 'Vacant')}</span>
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5">{getLabel('lockerClickToAllocate', 'Click to allocate')}</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-semibold text-warning-text flex items-center gap-1">
                      <Wrench size={11} aria-hidden="true" />
                      <span>{t('statusMaintenance')}</span>
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5">{getLabel('lockerServiceRequiredSub', 'Service required')}</p>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2 border-t border-border flex items-center justify-between gap-2 text-xs text-text-secondary font-mono">
                <span className="truncate">{displayValue(locker.branchName)}</span>
                <span className="whitespace-nowrap shrink-0 font-bold text-text-primary">
                  {isOccupied ? getLabel('lockerInUseBadge', 'In Use') : isFree ? getLabel('lockerReadyBadge', 'Ready') : getLabel('lockerFixBadge', 'Fix')}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:hidden" aria-label={t('lockerMatrixTitle')}>
        {visibleLockers.map((locker) => (
          <article key={`mobile-${locker.uuid ?? locker.id}`} className="rounded-xl border border-border bg-card p-4 shadow-card space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono font-bold text-text-primary flex items-center gap-1.5">
                <KeyRound size={14} className="text-primary-text" aria-hidden="true" /> #{locker.id}
              </div>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${ADMIN_LOCKER_MATRIX_STATUS_CLASS[locker.status] ?? ''}`}>
                {locker.status === 'free' ? getLabel('lockerStatusAvailableFree', 'Available Free') : locker.status === 'occupied' ? t('statusOccupied') : locker.status === 'maintenance' ? t('statusMaintenance') : t('statusUnknown')}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-text-secondary">{getLabel('lockerColBranch', 'Branch')}</dt>
                <dd className="text-text-primary font-medium">{displayValue(locker.branchName ?? selectedBranchName)}</dd>
              </div>
              <div>
                <dt className="text-text-secondary">{getLabel('lockerColStudent', 'Assigned Student')}</dt>
                <dd className="text-text-primary font-semibold">{displayValue(locker.student)}</dd>
              </div>
              <div>
                <dt className="text-text-secondary">{getLabel('lockerColPhone', 'Contact Phone')}</dt>
                <dd className="text-text-secondary font-mono">{maskPhone(locker.phone)}</dd>
              </div>
              <div>
                <dt className="text-text-secondary">{getLabel('lockerColShift', 'Shift')}</dt>
                <dd className="text-text-secondary">{displayValue(locker.shift)}</dd>
              </div>
            </dl>
            <div className="pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => onSelectLocker(locker)}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1 px-3 py-2 rounded-lg border border-border-focus bg-primary-subtle text-xs font-semibold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-opacity cursor-pointer"
              >
                {getLabel('lockerManageBtn', 'Manage')}
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden md:block w-full border border-border rounded-xl overflow-x-auto bg-surface-highlight">
        <table className="w-full text-xs text-left">
          <thead className="bg-card border-b border-border font-bold text-text-secondary uppercase tracking-wider whitespace-nowrap">
            <tr>
              <th className="p-3">{getLabel('lockerColNumber', 'Locker No')}</th>
              <th className="p-3">{getLabel('lockerColBranch', 'Branch')}</th>
              <th className="p-3">{getLabel('lockerColStatus', 'Status')}</th>
              <th className="p-3">{getLabel('lockerColStudent', 'Assigned Student')}</th>
              <th className="p-3">{getLabel('lockerColPhone', 'Contact Phone')}</th>
              <th className="p-3">{getLabel('lockerColShift', 'Shift')}</th>
              <th className="p-3 text-right">{getLabel('lockerColAction', 'Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-text-primary">
            {visibleLockers.map((locker) => (
              <tr key={locker.uuid ?? locker.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                <td className="p-3 font-mono font-bold text-text-primary">
                  <div className="flex items-center gap-1.5">
                    <KeyRound size={13} className="text-primary-text shrink-0" aria-hidden="true" />
                    <span>#{locker.id}</span>
                  </div>
                </td>
                <td className="p-3 text-text-secondary font-medium">{displayValue(locker.branchName ?? selectedBranchName)}</td>
                <td className="p-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${ADMIN_LOCKER_MATRIX_STATUS_CLASS[locker.status] ?? ''}`}>
                    {locker.status === 'free' ? getLabel('lockerStatusAvailableFree', 'Available Free') : locker.status === 'occupied' ? t('statusOccupied') : locker.status === 'maintenance' ? t('statusMaintenance') : t('statusUnknown')}
                  </span>
                </td>
                <td className="p-3 font-semibold text-text-primary">
                  {locker.student ?? <span className="text-text-secondary font-normal italic">— ({getLabel('lockerVacantLabel', 'Vacant')})</span>}
                </td>
                <td className="p-3 text-text-secondary font-mono">{maskPhone(locker.phone)}</td>
                <td className="p-3 text-text-secondary">{displayValue(locker.shift)}</td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() => onSelectLocker(locker)}
                    className="inline-flex min-h-11 items-center gap-1 px-3 py-1 rounded-lg border border-border-focus bg-primary-subtle text-xs font-semibold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-opacity cursor-pointer"
                  >
                    {getLabel('lockerManageBtn', 'Manage')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

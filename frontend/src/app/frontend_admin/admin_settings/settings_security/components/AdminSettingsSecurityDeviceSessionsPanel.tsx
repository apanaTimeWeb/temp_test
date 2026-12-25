'use client';
// RESPONSIBILITY: Displays active staff device sessions and enforces single/bulk revocation via live backend API.
// DATA FLOW: AdminSettingsSecurityPage -> useAdminSecuritySessions -> DELETE /api/v1/admin/settings/security/sessions.

import { useAdminSecuritySessions } from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecuritySessions';
import { resolveAdminSettingsSecurityErrorMessage } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { displayValue } from '@/lib/display_value';
import { format } from 'date-fns';
import { ArrowDown, ArrowUp, ArrowUpDown, Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

type DeviceSortField = 'userName' | 'device' | 'ipAddress' | 'lastSeenAt';

function formatDeviceDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? displayValue(value) : format(d, 'dd MMM yyyy, hh:mm a');
}

export default function AdminSecurityDeviceSessionsPanel() {
  const t = useTranslations('ADMIN_SECURITY');
  const { sessions, isLoading, isError, error, reload, isRevoking, revokeSession, revokeSessions } =
    useAdminSecuritySessions();

  const [sortField, setSortField] = useState<DeviceSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [pendingRevoke, setPendingRevoke] = useState<{ mode: 'single'; id: string; device: string; ip: string | null } | { mode: 'other' } | null>(null);

  const handleConfirmRevoke = async () => {
    if (!pendingRevoke) return;
    const target = pendingRevoke;
    setPendingRevoke(null);
    if (target.mode === 'single') await handleRevokeSession(target.id, target.device, target.ip);
    else await handleRevokeAllSessions();
  };
  const toggleSort = (field: DeviceSortField) => {
    setPage(0);
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

  const sortedDevices = useMemo(() => {
    if (!sortField) return sessions;
    return [...sessions].sort((a, b) => {
      const aVal = String(a[sortField] ?? '');
      const bVal = String(b[sortField] ?? '');
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [sessions, sortField, sortDirection]);

  const paginatedDevices = useMemo(
    () => sortedDevices.slice(page * pageSize, (page + 1) * pageSize),
    [sortedDevices, page, pageSize],
  );

  const handleRevokeSession = async (sessionId: string, deviceName: string, ip: string | null) => {
    try {
      await revokeSession(sessionId);
      toast.success(`Session for ${deviceName} (${displayValue(ip)}) terminated successfully`, { id: `admin-security-device-revoke-${sessionId}` });
    } catch (err) {
      toast.error(resolveAdminSettingsSecurityErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('TOAST_REVOKE_DEVICE_ERROR') }), { id: `admin-security-device-revoke-error-${sessionId}` });
    }
  };

  const handleRevokeAllSessions = async () => {
    if (sessions.length === 0) return;
    try {
      const res = await revokeSessions('other');
      toast.success(`Terminated ${res?.revokedCount ?? 0} device session(s)`, { id: 'admin-security-device-revoke-all' });
    } catch (err) {
      toast.error(resolveAdminSettingsSecurityErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('TOAST_TERMINATE_SESSIONS_ERROR') }), { id: 'admin-security-device-revoke-all-error' });
    }
  };

  const renderSortableHeader = (field: DeviceSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="p-3 whitespace-nowrap">
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded px-1 -mx-1"
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            ) : (
              <ArrowDown className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={14} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <section className="admin-card p-6" aria-labelledby="admin-security-active-sessions-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="admin-security-active-sessions-title" className="text-base font-semibold text-text-primary">
            {t('ACTIVE_SESSIONS_TITLE')}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Active authenticated browsers and mobile devices across your tenant.
          </p>
        </div>
        {sessions.filter((s) => !s.current).length > 0 && (
          <button
            type="button"
            disabled={isRevoking}
            onClick={() => setPendingRevoke({ mode: 'other' })}
            data-testid="admin-security-revoke-all-sessions-btn"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-danger bg-danger-bg px-3.5 py-2 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 motion-safe:transition-opacity shadow-card"
          >
            {isRevoking ? <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" /> : <ShieldAlert size={15} aria-hidden="true" />}
            <span>Revoke Other Devices ({sessions.filter((s) => !s.current).length})</span>
          </button>
        )}
      </div>

      {isError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSettingsSecurityErrorMessage(error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('ERROR_LOAD_DEVICE_SESSIONS') })}</span>
          <button type="button" onClick={() => void reload()} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            {t('RETRY')}
          </button>
        </div>
      )}

      {isLoading && sessions.length === 0 ? (
        <div role="status" className="mt-6 p-8 text-center text-sm text-text-secondary">{t('DEVICE_LOADING')}</div>
      ) : sessions.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-10 text-center">
          <p className="font-medium text-text-primary">{t('DEVICE_EMPTY_TITLE')}</p>
          <p className="mt-1 text-sm text-text-secondary">{t('DEVICE_EMPTY_DESC')}</p>
        </div>
      ) : (
        <>
          <div className="mt-4 space-y-3 md:hidden">
            {paginatedDevices.map((device) => (
              <article key={device.id} className="rounded-lg border border-border p-4">
                <dl className="grid grid-cols-1 gap-2 text-sm">
                  <div>
                    <dt className="text-text-secondary">{t('COLUMN_MANAGER')}</dt>
                    <dd className="flex flex-wrap items-center gap-1.5 font-medium text-text-primary">
                      <span>{displayValue(device.userName)}</span>
                      <span className="admin-badge">{displayValue(device.userRole)}</span>
                      {device.current && <span className="admin-badge admin-badge-success">{t('CURRENT_SESSION')}</span>}
                    </dd>
                  </div>
                  <div><dt className="text-text-secondary">{t('COLUMN_DEVICE')}</dt><dd className="text-text-primary">{displayValue(device.device)}{device.browser ? ` / ${device.browser}` : ''}</dd></div>
                  <div><dt className="text-text-secondary">{t('COLUMN_LOCATION_IP')}</dt><dd className="break-words text-text-primary">{displayValue(device.location, 'Unknown')} ({displayValue(device.ipAddress)})</dd></div>
                  <div><dt className="text-text-secondary">{t('COLUMN_FIRST_SEEN')}</dt><dd className="text-text-primary">{formatDeviceDate(device.lastSeenAt)}</dd></div>
                  {!device.current && (
                    <div>
                      <dt className="text-text-secondary">{t('COLUMN_ACTION')}</dt>
                      <dd className="pt-1">
                        <button
                          type="button"
                          disabled={isRevoking}
                          className="admin-btn-ghost-danger min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90 disabled:opacity-50 motion-safe:transition-opacity"
                          onClick={() => setPendingRevoke({ mode: 'single', id: device.id, device: displayValue(device.device), ip: device.ipAddress })}
                          data-testid={`admin_security-control-revoke-mobile-${device.id}`}
                        >
                          <LogOut size={14} aria-hidden="true" />
                          <span>{t('REVOKE')}</span>
                        </button>
                      </dd>
                    </div>
                  )}
                </dl>
              </article>
            ))}
          </div>

          <div className="w-full mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[47.5rem] text-left text-sm">
              <thead>
                <tr className="h-12 bg-surface-highlight uppercase text-xs text-text-secondary font-semibold border-b border-border">
                  {renderSortableHeader('userName', t('COLUMN_MANAGER'))}
                  {renderSortableHeader('device', t('COLUMN_DEVICE'))}
                  {renderSortableHeader('ipAddress', t('COLUMN_LOCATION_IP'))}
                  {renderSortableHeader('lastSeenAt', t('COLUMN_FIRST_SEEN'))}
                  <th scope="col" className="p-3 text-right">{t('COLUMN_ACTION')}</th>
                </tr>
              </thead>
              <tbody>
                {paginatedDevices.map((device) => (
                  <tr key={device.id} className="h-12 border-b border-border text-text-primary motion-safe:transition-colors hover:bg-surface-hover even:bg-surface-zebra">
                    <td className="p-3 font-medium text-text-primary">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{displayValue(device.userName)}</span>
                        <span className="admin-badge">{displayValue(device.userRole)}</span>
                        {device.current && <span className="admin-badge admin-badge-success">{t('CURRENT_SESSION')}</span>}
                      </div>
                    </td>
                    <td className="p-3 text-text-primary">{displayValue(device.device)}{device.browser ? ` / ${device.browser}` : ''}</td>
                    <td className="p-3 text-text-secondary">{displayValue(device.location, 'Unknown')} ({displayValue(device.ipAddress)})</td>
                    <td className="p-3 text-text-secondary">{formatDeviceDate(device.lastSeenAt)}</td>
                    <td className="p-3 text-right">
                      {!device.current && (
                        <button
                          type="button"
                          disabled={isRevoking}
                          data-testid={`admin_security-AdminSettingsSecurityMain-control-revoke-${device.id}`}
                          className="admin-btn-ghost-danger min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90 disabled:opacity-50 motion-safe:transition-opacity"
                          onClick={() => setPendingRevoke({ mode: 'single', id: device.id, device: displayValue(device.device), ip: device.ipAddress })}
                          title={t('DEVICE_REVOKE_TITLE')}
                        >
                          <LogOut size={14} aria-hidden="true" />
                          <span>{t('REVOKE')}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminTablePagination page={page} pageSize={pageSize} totalCount={sortedDevices.length} onPageChange={setPage} onPageSizeChange={(newSize: number) => { setPageSize(newSize); setPage(0); }} />
        </>
      )}

      {pendingRevoke && (
        <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isRevoking) setPendingRevoke(null); }}>
          <DialogContent className="relative w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog">
            <DialogTitle className="text-lg font-bold text-text-primary">
              {pendingRevoke.mode === 'other' ? t('TERMINATE_OTHER_SESSIONS') : t('FORCE_LOGOUT')}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-text-secondary">
              {pendingRevoke.mode === 'other'
                ? t('SESSIONS_REVOKE_OTHER_DESC')
                : t('SESSIONS_REVOKE_SINGLE_DESC', { userName: pendingRevoke.device, ip: displayValue(pendingRevoke.ip) })}
            </DialogDescription>
            <DialogFooter className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={isRevoking}
                onClick={() => setPendingRevoke(null)}
                className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover"
              >
                {t('CANCEL')}
              </button>
              <button
                type="button"
                disabled={isRevoking}
                data-testid="admin-security-device-confirm-revoke-btn"
                onClick={() => void handleConfirmRevoke()}
                className="min-h-11 rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 disabled:opacity-50"
              >
                {t('REVOKE')}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}

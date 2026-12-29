'use client';
/** Responsibility: Superadmin Security Operations Panels; keep this view focused on IP firewall rule management and delegate domain/state logic to module-owned hooks. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminSecurityIpFirewallOperationsPanels -> accessible feature presentation; persistence stays at the leaf API boundary. */
import SuperadminSecurityIpFirewallPagination from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/components/SuperadminSecurityIpFirewallPagination';
import { Ban, Trash2, Globe, Download, Search, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type {
  IpFirewallActionFilter,
  SuperadminSecurityOperationsPanelsProps,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/types/SuperadminSecurityIpFirewallOperationsPanelsComponentTypes';

/**
 * Renders the IP Firewall operations table, creation form, filter/search controls, and server pagination.
 */
export default function SuperadminSecurityIpFirewallOperationsPanels({
  activeTab,
  newIp,
  setNewIp,
  newAction,
  setNewAction,
  newReason,
  setNewReason,
  actionFilter,
  setActionFilter,
  searchQuery,
  setSearchQuery,
  ipRules,
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  isCreating = false,
  isExporting = false,
  handleAddIp,
  handleDeleteIp,
  handleExportLogs,
  deletingIpId,
}: SuperadminSecurityOperationsPanelsProps) {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');

  return (
    <>
      {activeTab === 'IP Firewall' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 motion-safe:animate-fade-in motion-reduce:animate-none flex flex-col space-y-6">
          <div className="flex flex-col gap-4 border-b border-border pb-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-text-primary mb-1 flex items-center gap-2">
                  <Globe size={20} className="shrink-0 text-danger-text" aria-hidden="true" />
                  <span className="truncate">{tCopy("COPY.NETWORK_ACCESS_RULES")}</span>
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary">
                  {tCopy("COPY.BLOCK_MALICIOUS_IPS_OR_RESTRICT_ADMIN_ACCESS_TO_SPECIFIC_OFFICE_NETWORKS")}
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportLogs}
                disabled={isExporting || totalItems === 0}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface hover:bg-surface-hover px-3.5 py-2 text-xs font-semibold text-text-primary shadow-xs motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed self-start sm:self-auto"
              >
                <Download size={14} aria-hidden="true" />
                <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
              </button>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
              <input
                id="security-ip-firewall-cidr"
                name="cidr"
                maxLength={64}
                type="text"
                aria-label="IP address or CIDR block"
                placeholder={tCopy("COPY.IP_ADDRESS_E_G_192_168_1_1")}
                className="w-full min-h-11 lg:w-56 rounded-xl border border-border bg-input px-3.5 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
                value={newIp}
                onChange={(e) => setNewIp(e.target.value)}
                data-testid="superadmin-security-ip-firewall-cidr-input"
              />
              <select
                id="security-ip-firewall-action"
                name="action"
                aria-label="Firewall rule action"
                value={newAction}
                onChange={(e) => setNewAction(e.target.value as 'ALLOW' | 'BLOCK')}
                className="w-full min-h-11 lg:w-36 rounded-xl border border-border bg-input px-3 py-2 text-xs sm:text-sm font-semibold text-text-primary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring cursor-pointer"
              >
                <option value="BLOCK">Block CIDR</option>
                <option value="ALLOW">Allow CIDR</option>
              </select>
              <input
                id="security-ip-firewall-reason"
                name="reason"
                maxLength={200}
                type="text"
                aria-label="Reason note"
                placeholder="Reason (optional, min 3 chars if entered)"
                className="w-full min-h-11 lg:flex-1 rounded-xl border border-border bg-input px-3.5 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
              />
              <button
                type="button"
                disabled={!newIp.trim() || isCreating}
                onClick={handleAddIp}
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold shadow-xs motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  newAction === 'ALLOW'
                    ? 'border-success bg-success-bg text-success-text hover:opacity-90'
                    : 'border-danger bg-danger-bg text-danger-text hover:opacity-90'
                }`}
                data-testid="superadmin-security-ip-firewall-submit-btn"
              >
                {newAction === 'ALLOW' ? <ShieldCheck size={15} aria-hidden="true" /> : <Ban size={15} aria-hidden="true" />}
                <span>{isCreating ? 'Saving...' : newAction === 'ALLOW' ? 'Allow IP' : tCopy("COPY.BLOCK_IP")}</span>
              </button>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-surface p-1 border border-border gap-1">
              {(['ALL', 'BLOCK', 'ALLOW'] as const).map((filterKey: IpFirewallActionFilter) => (
                <button
                  key={filterKey}
                  type="button"
                  aria-pressed={actionFilter === filterKey}
                  onClick={() => setActionFilter(filterKey)}
                  className={`min-h-11 rounded-lg px-3 py-1.5 text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                    actionFilter === filterKey
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {filterKey === 'ALL' ? 'All Rules' : filterKey === 'BLOCK' ? 'Blocked' : 'Allowed'}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
              <input
                id="security-ip-firewall-search"
                name="search"
                type="search"
                aria-label="Search IP rules"
                placeholder="Search CIDR or reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-11 rounded-xl border border-border bg-input pl-8 pr-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-focus-ring"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-surface text-text-secondary uppercase tracking-wider text-xs border-b border-border whitespace-nowrap">
                  <tr>
                    <th scope="col" className="py-3.5 px-4 font-semibold">{tCopy("COPY.IP_CIDR")}</th>
                    <th scope="col" className="py-3.5 px-4 font-semibold">{tCopy("COPY.RULE_TYPE")}</th>
                    <th scope="col" className="py-3.5 px-4 font-semibold">{tCopy("COPY.REASON_NOTE")}</th>
                    <th scope="col" className="py-3.5 px-4 font-semibold">{tCopy("COPY.DATE_ADDED")}</th>
                    <th scope="col" className="py-3.5 px-4 font-semibold text-right">{tCopy("COPY.ACTION")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ipRules.map((rule) => {
                    const isBlocked = rule.type === 'BLOCKED';
                    return (
                      <tr key={rule.id} className="motion-safe:transition-colors hover:bg-surface-hover">
                        <td className="py-3.5 px-4 font-mono font-semibold text-text-primary whitespace-nowrap">
                          <span className="bg-primary-subtle text-primary-text px-2.5 py-1 rounded-lg border border-border">
                            {rule.ip}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                              isBlocked
                                ? 'border-danger bg-danger-bg text-danger-text'
                                : 'border-success bg-success-bg text-success-text'
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${isBlocked ? 'bg-danger' : 'bg-success'}`} />
                            {tCopy(isBlocked ? 'COPY.STATUS_BLOCKED' : 'COPY.STATUS_ALLOWED')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-text-primary">{rule.reason}</td>
                        <td className="py-3.5 px-4 text-text-secondary text-xs font-mono whitespace-nowrap">
                          {Number.isNaN(Date.parse(rule.date)) ? rule.date : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(rule.date))}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={deletingIpId === rule.id}
                            onClick={() => handleDeleteIp(rule.id)}
                            aria-label={`Delete IP firewall rule ${rule.ip}`}
                            title="Delete IP firewall rule"
                            className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-lg text-danger-text hover:bg-danger-bg cursor-pointer motion-safe:transition-all disabled:opacity-50"
                            data-testid={`superadmin-security-ip-firewall-delete-btn-${String(rule.id)}`}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {ipRules.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-text-secondary">
                        No firewall rules configured.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <SuperadminSecurityIpFirewallPagination
              page={Math.max(0, page - 1)}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={(nextZeroIndexed) => onPageChange(nextZeroIndexed)}
              onPageSizeChange={onPageSizeChange}
              itemLabel="IP rules"
            />
          </div>
        </div>
      )}
    </>
  );
}

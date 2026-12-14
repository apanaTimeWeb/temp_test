'use client';
/** Responsibility: Superadmin Security Operations Panels; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminSecurityIpFirewallOperationsPanels formatting/filtering -> accessible feature presentation; persistence stays at the leaf API boundary. */
import { useState, useMemo } from 'react';
import { SuperadminTablePagination } from '@/app/frontend_superadmin/components/SuperadminTablePagination';
import { Ban, Trash2, Globe, Shield, Calendar, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminSecurityOperationsPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/types/SuperadminSecurityIpFirewallOperationsPanelsComponentTypes';

/**
 * Renders the `superadmin_security` view owned by `SuperadminSecurityIpFirewallOperationsPanels`.
 * Demonstration mutations remain local preview behavior and do not imply server persistence.
 */
export default function SuperadminSecurityIpFirewallOperationsPanels({
  activeTab,
  newIp,
  setNewIp,
  ipRules,
  handleAddIp,
  handleDeleteIp,
  deletingIpId,
}: SuperadminSecurityOperationsPanelsProps) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const paginatedIpRules = useMemo(() => {
    return ipRules.slice(page * pageSize, (page + 1) * pageSize);
  }, [ipRules, page, pageSize]);
  const tCopy = useTranslations('SUPERADMIN_SECURITY');

  return (
    <>
      {activeTab === 'IP Firewall' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 motion-safe:animate-fade-in motion-reduce:animate-none flex flex-col space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border pb-5">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-text-primary mb-1 flex items-center gap-2">
                <Globe size={20} className="shrink-0 text-danger-text" />
                <span className="truncate">{tCopy("COPY.NETWORK_ACCESS_RULES")}</span>
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary">
                {tCopy("COPY.BLOCK_MALICIOUS_IPS_OR_RESTRICT_ADMIN_ACCESS_TO_SPECIFIC_OFFICE_NETWORKS")}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
              <input maxLength={250}
                type="text"
                aria-label="IP address or CIDR block to block"
                placeholder={tCopy("COPY.IP_ADDRESS_E_G_192_168_1_1")}
                className="w-full sm:w-64 rounded-xl border border-border bg-input px-3.5 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
                value={newIp}
                onChange={(e) => setNewIp(e.target.value)}
                data-testid="superadmin-security-security-operations-panels-ip-address-to-block-sample-preview-only-1"
              />
              <button
                type="button"
                disabled={!newIp.trim()}
                onClick={handleAddIp}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-danger bg-danger-bg hover:bg-danger-bg px-4 py-2 text-xs sm:text-sm font-semibold text-danger-text shadow-xs motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid="superadmin-security-security-operations-panels-unavailable-no-verified-firewall-api-contract-is-supplied-2"
              >
                <Ban size={15} />
                <span>{tCopy("COPY.BLOCK_IP")}</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-surface text-text-secondary uppercase tracking-wider text-xs border-b border-border whitespace-nowrap">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">{tCopy("COPY.IP_CIDR")}</th>
                    <th className="py-3.5 px-4 font-semibold">{tCopy("COPY.RULE_TYPE")}</th>
                    <th className="py-3.5 px-4 font-semibold">{tCopy("COPY.REASON_NOTE")}</th>
                    <th className="py-3.5 px-4 font-semibold">{tCopy("COPY.DATE_ADDED")}</th>
                    <th className="py-3.5 px-4 font-semibold text-right">{tCopy("COPY.ACTION")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedIpRules.map((rule) => {
                    const rawAction = String((rule as unknown as { action?: unknown }).action ?? rule.type ?? '').toUpperCase();
                    const isBlocked = rawAction === 'BLOCK' || rawAction === 'BLOCKED';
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
                        <td className="py-3.5 px-4 text-text-secondary text-xs font-mono whitespace-nowrap">{rule.date}</td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={!handleDeleteIp || deletingIpId === rule.id}
                            onClick={() => handleDeleteIp?.(rule.id)}
                            aria-label={`Delete IP firewall rule ${rule.ip}`}
                            title="Delete IP firewall rule"
                            className="inline-flex items-center justify-center p-2 rounded-lg text-danger-text hover:bg-danger-bg cursor-pointer motion-safe:transition-all disabled:opacity-50"
                            data-testid={`superadmin-security-ip-firewall-delete-btn-${String(rule.id)}`}
                          >
                            <Trash2 size={15} />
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
            <SuperadminTablePagination
              page={page}
              pageSize={pageSize}
              totalItems={ipRules.length}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              itemLabel="IP rules"
            />
          </div>
        </div>
      )}
    </>
  );
}

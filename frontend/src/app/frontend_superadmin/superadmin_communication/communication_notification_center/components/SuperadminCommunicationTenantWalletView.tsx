'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Wallet, Plus, CheckCircle2, AlertTriangle, Search, RefreshCw, Loader2,
} from 'lucide-react';
import {
  useSuperadminTenantWalletsQuery,
  useTopUpTenantWalletMutation,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';
import type { TenantMessagingWallet } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';
import { createIdempotencyKey } from '@/lib/api';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { ModalPortal } from '@/components/ui/ModalPortal';

export function SuperadminCommunicationTenantWalletView() {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  const { data: walletsData, isLoading, isError, refetch } = useSuperadminTenantWalletsQuery();
  const topUpMutation = useTopUpTenantWalletMutation();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedWallet, setSelectedWallet] = useState<TenantMessagingWallet | null>(null);
  const [topUpAmount, setTopUpAmount] = useState<number>(1000);
  const intentKeysRef = useRef<Map<string, string>>(new Map());

  useModalScrollLock(Boolean(selectedWallet));

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!selectedWallet) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelectedWallet(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedWallet]);

  const wallets = walletsData ?? [];

  const filtered = wallets.filter((w) =>
    w.tenant.toLowerCase().includes(debouncedSearch.toLowerCase()) || w.plan.toLowerCase().includes(debouncedSearch.toLowerCase())
  );

  const formatWalletMoney = (amt: number, currency = 'INR') => {
    const code = (currency || 'INR').trim().toUpperCase();
    try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: code, maximumFractionDigits: Number.isInteger(amt) ? 0 : 2 }).format(amt); } catch { return `${code} ${amt.toLocaleString('en-IN')}`; }
  };
  const poolByCurrency = new Map<string, number>();
  for (const w of wallets) poolByCurrency.set((w.currency || 'INR').trim().toUpperCase(), (poolByCurrency.get((w.currency || 'INR').trim().toUpperCase()) ?? 0) + w.balance);
  const totalPoolText = poolByCurrency.size === 0 ? formatWalletMoney(0, 'INR') : Array.from(poolByCurrency.entries()).map(([cur, amt]) => formatWalletMoney(amt, cur)).join(' + ');
  const totalWaCredits = wallets.reduce((sum, w) => sum + w.waCredits, 0);
  const lowBalanceCount = wallets.filter((w) => w.balance < 200).length;

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWallet || topUpMutation.isPending) return;
    const slot = `${selectedWallet.id}:${topUpAmount}`;
    const key = intentKeysRef.current.get(slot) ?? createIdempotencyKey();
    intentKeysRef.current.set(slot, key);
    try {
      await topUpMutation.mutateAsync({ libraryId: selectedWallet.id, amountInr: topUpAmount, idempotencyKey: key });
      intentKeysRef.current.delete(slot);
      setSelectedWallet(null);
    } catch {
      // Error surfaced via mutation onError toast; preserve key for safe retry
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 rounded-2xl bg-card border border-border flex items-center justify-center text-text-secondary text-sm shadow-card">
        <RefreshCw className="w-5 h-5 motion-safe:animate-spin mr-2 text-primary-text" aria-hidden="true" />
        <span>{t('WALLET_LOADING')}</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 rounded-2xl bg-danger-bg border border-border text-center space-y-3" role="alert">
        <p className="text-sm font-semibold text-danger-text">{t('WALLET_LOAD_ERROR')}</p>
        <button
          type="button"
          onClick={() => { void refetch(); }}
          className="inline-flex min-h-11 items-center px-4 py-2 rounded-xl bg-surface border border-border text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-all"
        >
          {t('LOGS_RETRY_FETCH')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">Total Prepaid Pool</div>
          <div className="text-2xl font-extrabold text-primary-text font-mono">{totalPoolText}</div>
          <div className="text-xs text-text-secondary mt-1">Tenant wallet balances held in escrow</div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">WhatsApp Credits Available</div>
          <div className="text-2xl font-extrabold text-success-text font-mono">{totalWaCredits.toLocaleString('en-IN')}</div>
          <div className="text-xs text-text-secondary mt-1">@ ₹0.25 per outgoing utility message</div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">Active Tenant Wallets</div>
          <div className="text-2xl font-extrabold text-warning-text font-mono">{wallets.length}</div>
          <div className="text-xs text-text-secondary mt-1">Synced from library accounts</div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card shadow-card">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">Low Balance Alerts (&lt; ₹200)</div>
          <div className="text-2xl font-extrabold text-danger-text font-mono">{lowBalanceCount} Libraries</div>
          <div className="text-xs text-danger-text mt-1">Auto-recharge prompt eligible</div>
        </div>
      </div>

      {/* Main Table */}
      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div className="p-4 border-b border-border bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Wallet size={18} className="text-success-text" />
            <h3 className="text-sm font-bold text-text-primary">Tenant Messaging Wallets & Auto-Recharge Status</h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              id="notif-wallet-search"
              name="walletSearch"
              maxLength={100}
              type="search"
              aria-label="Filter tenant wallets by library name or plan"
              placeholder="Filter by library name or plan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-h-11 w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-input text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus"
            />
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="border-b border-border bg-surface text-text-secondary uppercase tracking-wider font-semibold text-xs whitespace-nowrap">
              <tr>
                <th scope="col" className="p-3.5">{t('WALLET_COL_TENANT')}</th>
                <th scope="col" className="p-3.5">{t('WALLET_COL_PLAN')}</th>
                <th scope="col" className="p-3.5 text-right">{t('WALLET_COL_BALANCE')}</th>
                <th scope="col" className="p-3.5 text-right">{t('WALLET_COL_WA')}</th>
                <th scope="col" className="p-3.5 text-right">{t('WALLET_COL_SMS')}</th>
                <th scope="col" className="p-3.5 text-right">{t('WALLET_COL_BURN')}</th>
                <th scope="col" className="p-3.5 text-center">{t('WALLET_COL_STATUS')}</th>
                <th scope="col" className="p-3.5 text-right">{t('WALLET_COL_ACTIONS')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-text-primary">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-text-secondary">
                    {t('WALLET_EMPTY')}
                  </td>
                </tr>
              ) : filtered.map((w) => (
                <tr key={w.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="p-3.5 font-bold text-text-primary">{w.tenant}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-border">
                      {w.plan}
                    </span>
                  </td>
                  <td className="p-3.5 text-right font-mono font-bold text-success-text text-sm">
                    {formatWalletMoney(w.balance, w.currency)}
                  </td>
                  <td className="p-3.5 text-right font-mono text-text-primary">
                    {w.waCredits.toLocaleString('en-IN')} msgs
                  </td>
                  <td className="p-3.5 text-right font-mono text-text-secondary">
                    {w.smsCredits.toLocaleString('en-IN')} msgs
                  </td>
                  <td className="p-3.5 text-right font-mono text-text-secondary">
                    ₹{w.monthlySpend.toLocaleString('en-IN')}
                  </td>
                  <td className="p-3.5 text-center">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border border-border ${
                      w.status === 'Healthy'
                        ? 'bg-success-bg text-success-text'
                        : w.status === 'Low'
                        ? 'bg-warning-bg text-warning-text'
                        : 'bg-danger-bg text-danger-text'
                    }`}>
                      {w.status === 'Healthy' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                      <span>{w.status}</span>
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedWallet(w)}
                      className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-lg bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm cursor-pointer motion-safe:transition-all motion-safe:active:scale-95"
                    >
                      <Plus size={12} /> Top-Up Wallet
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top-up Modal */}
      {selectedWallet && (
        <ModalPortal><div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-topup-modal-title"
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedWallet(null); }}
        >
          <div className="relative w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary">
            <div className="flex items-center gap-2 mb-4 border-b border-border pb-3">
              <Wallet className="text-success-text" size={20} aria-hidden="true" />
              <div>
                <h3 id="wallet-topup-modal-title" className="text-base font-bold text-text-primary">{t('WALLET_TOPUP_TITLE')}</h3>
                <p className="text-xs text-text-secondary">{selectedWallet.tenant}</p>
              </div>
            </div>

            <form onSubmit={handleTopUp} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl border border-border bg-success-bg grid grid-cols-2 gap-2 text-text-primary">
                <div>
                  <span className="text-text-secondary block text-xs">Current Balance:</span>
                  <span className="font-mono font-bold text-success-text text-sm">₹{selectedWallet.balance}</span>
                </div>
                <div>
                  <span className="text-text-secondary block text-xs">Current WhatsApp Credits:</span>
                  <span className="font-mono font-semibold text-text-primary">{selectedWallet.waCredits} msgs</span>
                </div>
              </div>

              <div>
                <label className="block text-text-secondary mb-1.5 font-medium">Select Top-Up Package</label>
                <div className="grid grid-cols-3 gap-2">
                  {[500, 1000, 5000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTopUpAmount(amt)}
                      className={`p-2.5 rounded-xl border text-center motion-safe:transition-all cursor-pointer ${
                        topUpAmount === amt
                          ? 'border-border-focus bg-success-bg text-success-text font-bold'
                          : 'border-border bg-surface text-text-secondary hover:border-border-focus'
                      }`}
                    >
                      <div className="font-mono text-sm">₹{amt}</div>
                      <div className="text-xs text-text-secondary">{Math.floor(amt / 0.25)} msgs</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setSelectedWallet(null)}
                  className="min-h-11 px-4 py-2 rounded-xl border border-border text-text-secondary hover:bg-surface-hover text-xs font-semibold cursor-pointer"
                >
                  {t('WALLET_CANCEL')}
                </button>
                <button
                  type="submit"
                  disabled={topUpMutation.isPending}
                  className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {topUpMutation.isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" />
                      <span>Recharging…</span>
                    </>
                  ) : (
                    <span>Confirm Recharge (₹{topUpAmount})</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div></ModalPortal>
      )}
    </div>
  );
}

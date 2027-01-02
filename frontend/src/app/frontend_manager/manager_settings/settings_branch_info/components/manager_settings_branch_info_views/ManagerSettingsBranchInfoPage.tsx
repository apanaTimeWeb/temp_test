'use client';

import { ManagerSettingsBranchInfoLoadingState } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/ManagerSettingsBranchInfoLoadingState';
import { ManagerSettingsBranchInfoWifiModal } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_modals/ManagerSettingsBranchInfoWifiModal';
import '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_styles/ManagerSettingsBranchInfoStyles.css';
import { ManagerSettingsBranchInfoContactsAndAudit } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_views/ManagerSettingsBranchInfoContactsAndAudit';
import { ManagerSettingsBranchInfoFacilityCard } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_views/ManagerSettingsBranchInfoFacilityCard';
import { ManagerSettingsBranchInfoHero } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_views/ManagerSettingsBranchInfoHero';
import { ManagerSettingsBranchInfoKpis } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_views/ManagerSettingsBranchInfoKpis';
import { ManagerSettingsBranchInfoWifiCard } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_views/ManagerSettingsBranchInfoWifiCard';
import { useManagerBranchInfoForm } from '@/app/frontend_manager/manager_settings/settings_branch_info/hooks/useManagerSettingsBranchInfoForm';
import {
  BranchInfoApiError,
  resolveSafeBranchInfoErrorMessage,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoFormatting';
import {
  canGenerateWifiQr,
  formatWifiQrPayload,
  generateQrMatrix,
  generateQrSvgPath,
  type WifiQrSecurity,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoWifiQr';
import { Building2, Share2, Wifi } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

/** Main branch information dashboard view with live Wi-Fi QR standee and clipboard actions. */
export default function ManagerSettingsBranchInfoPage() {
  const tManagerUi = useTranslations('manager.manager_branch_info.ui');
  const { branchData, isLoading, isError, error, isWifiError, hasWifiPassword, isSaving, refetch, revealWifiCredentials, saveWifiSettings } = useManagerBranchInfoForm();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [isWifiModalOpen, setIsWifiModalOpen] = useState(false);
  const [showPagePassword, setShowPagePassword] = useState(false);
  const [wifiConfig, setWifiConfig] = useState<{ ssid: string; password: string; security: WifiQrSecurity }>({
    ssid: branchData.wifiSsid || '',
    password: branchData.wifiPassword || '',
    security: (branchData.wifiSecurity || 'WPA') as WifiQrSecurity,
  });

  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  useEffect(() => {
    setWifiConfig({
      ssid: branchData.wifiSsid || '',
      password: branchData.wifiPassword || '',
      security: (branchData.wifiSecurity || 'WPA') as WifiQrSecurity,
    });
  }, [branchData.wifiSsid, branchData.wifiPassword, branchData.wifiSecurity]);

  const pageQrState = useMemo<{ svg: { viewBox: string; path: string } | null; reason: 'missing' | 'too_long' | null }>(() => {
    if (!canGenerateWifiQr(wifiConfig)) {
      return { svg: null, reason: 'missing' };
    }
    try {
      const payload = formatWifiQrPayload(wifiConfig);
      if (!payload) return { svg: null, reason: 'missing' };
      return { svg: generateQrSvgPath(generateQrMatrix(payload, 'M'), 2), reason: null };
    } catch {
      return { svg: null, reason: 'too_long' };
    }
  }, [wifiConfig]);

  const copyToClipboard = async (text: string, label: string, key: string) => {
    if (!text) return;
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      toast.error(tManagerUi('clipboard_unavailable'), { id: `copy-err-${key}` });
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(tManagerUi('copied_label', { label }), { id: `copy-${key}` });
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      toast.error(tManagerUi('clipboard_failed'), { id: `copy-err-${key}` });
    }
  };

  const copyAllBranchDetails = async () => {
    const fullSummary = [
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      `🏛️ ${branchData.branchName || '—'} [${branchData.branchCode || '—'}]`,
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      `• ${tManagerUi('library_type')}: ${branchData.libraryType || '—'}`,
      `• ${tManagerUi('total_seating_capacity')}: ${branchData.totalSeatingCapacity === '' ? '—' : branchData.totalSeatingCapacity} | ${tManagerUi('total_floors')}: ${branchData.totalFloors === '' ? '—' : branchData.totalFloors}`,
      `• ${tManagerUi('total_shifts')}: ${branchData.totalShifts === '' ? '—' : branchData.totalShifts}`,
      `• ${tManagerUi('working_hours')}: ${branchData.workingHours || '—'}`,
      `• ${tManagerUi('address')}: ${branchData.address || '—'}`,
      `• ${tManagerUi('phone_number')}: ${branchData.phone || '—'}`,
      `• ${tManagerUi('support_phone')}: ${branchData.supportPhone || '—'}`,
      `• ${tManagerUi('support_email')}: ${branchData.supportEmail || '—'}`,
      `• ${tManagerUi('wifi_ssid')}: ${wifiConfig.ssid || '—'}`,
      `• ${tManagerUi('wifi_password')}: ${tManagerUi('wifi_password_omitted')}`,
      `• ${tManagerUi('manager_name')}: ${branchData.managerName || '—'}`,
      `• ${tManagerUi('establishment_date')}: ${branchData.establishmentDate || '—'}`,
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    ].join('\n');

    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      toast.error(tManagerUi('clipboard_unavailable'), { id: 'copy-all-branch-summary-error' });
      return;
    }
    try {
      await navigator.clipboard.writeText(fullSummary);
      toast.success(tManagerUi('branch_summary_copied'), { id: 'copy-all-branch-summary' });
    } catch {
      toast.error(tManagerUi('clipboard_failed'), { id: 'copy-all-branch-summary-error' });
    }
  };

  if (isLoading && !isWifiModalOpen) {
    return <ManagerSettingsBranchInfoLoadingState />;
  }

  return (
    <div
      data-testid="manager_settings_branch_info-page"
      className="mgr-page-animate relative pb-8 space-y-4 max-w-7xl mx-auto"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary flex items-center gap-2.5 tracking-tight">
            <Building2 className="text-warning shrink-0" size={24} />
            <span>{tManagerUi('branch_information')}</span>
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            {tManagerUi('branch_info_subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            data-testid="manager_settings_branch_info-btn-wifi-standee"
            onClick={() => {
          void revealWifiCredentials();
          setIsWifiModalOpen(true);
        }}
            className="min-h-11 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-warning-bg hover:opacity-80 text-warning-text border border-warning motion-safe:transition-all cursor-pointer shadow-sm"
            title={tManagerUi('open_wifi_standee_title')}
          >
            <Wifi size={14} className="text-warning-text" />
            <span>{tManagerUi('wifi_standee_qr')}</span>
          </button>

          <button
            type="button"
            data-testid="manager_settings_branch_info-btn-share-profile"
            onClick={() => void copyAllBranchDetails()}
            className="min-h-11 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-surface hover:bg-surface-hover text-text-primary border border-border hover:border-warning motion-safe:transition-all cursor-pointer shadow-sm"
            title={tManagerUi('share_profile_title')}
          >
            <Share2 size={14} className="text-warning" />
            <span>{tManagerUi('share_profile')}</span>
          </button>
        </div>
      </div>

      {isError ? (
        <div
          role="alert"
          data-testid="manager_settings_branch_info-error-banner"
          className="p-3 rounded-xl border border-danger bg-danger-bg text-danger-text text-xs flex items-center justify-between gap-2"
        >
          <span>
            {resolveSafeBranchInfoErrorMessage(
              error instanceof BranchInfoApiError ? error.message : undefined,
              error instanceof BranchInfoApiError ? error.statusCode : undefined,
              error instanceof BranchInfoApiError ? error.errorCode : undefined,
              tManagerUi('load_error_banner'),
            )}
          </span>
          <button
            type="button"
            data-testid="manager_settings_branch_info-btn-retry"
            onClick={() => void refetch()}
            className="min-h-11 px-3 py-1.5 rounded-lg border border-border bg-card text-text-primary text-xs font-semibold hover:bg-surface-hover cursor-pointer"
          >
            {tManagerUi('retry')}
          </button>
        </div>
      ) : null}

      {isWifiError && !isError ? (
        <div
          role="alert"
          data-testid="manager_settings_branch_info-wifi-error-banner"
          className="p-3 rounded-xl border border-warning bg-warning-bg text-warning-text text-xs"
        >
          {tManagerUi('wifi_load_error_banner')}
        </div>
      ) : null}

      <ManagerSettingsBranchInfoHero
        branchData={branchData}
        copiedKey={copiedKey}
        onCopy={(text, label, key) => void copyToClipboard(text, label, key)}
        onOpenWifiModal={() => {
          void revealWifiCredentials();
          setIsWifiModalOpen(true);
        }}
      />

      <ManagerSettingsBranchInfoKpis branchData={branchData} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <ManagerSettingsBranchInfoFacilityCard
          branchData={branchData}
          copiedKey={copiedKey}
          onCopy={(text, label, key) => void copyToClipboard(text, label, key)}
        />

        <div className="lg:col-span-5 space-y-4">
          <ManagerSettingsBranchInfoWifiCard
            wifiConfig={wifiConfig}
            hasWifiPassword={hasWifiPassword}
            wifiFrequency={branchData.wifiFrequency}
            pageQrSvg={pageQrState.svg}
            qrUnavailableReason={pageQrState.reason}
            showPagePassword={showPagePassword}
            setShowPagePassword={(next) => {
              if (next) void revealWifiCredentials();
              setShowPagePassword(next);
            }}
            copiedKey={copiedKey}
            onCopy={(text, label, key) => {
              if (key === 'card_pwd' && !text && hasWifiPassword) {
                void (async () => {
                  const res = await revealWifiCredentials();
                  const revealed = typeof res.data?.wifiPassword === 'string' ? res.data.wifiPassword : '';
                  if (revealed) await copyToClipboard(revealed, label, key);
                })();
                return;
              }
              void copyToClipboard(text, label, key);
            }}
            onOpenModal={() => {
              void revealWifiCredentials();
              setIsWifiModalOpen(true);
            }}
          />
          <ManagerSettingsBranchInfoContactsAndAudit branchData={branchData} />
        </div>
      </div>

      <ManagerSettingsBranchInfoWifiModal
        isOpen={isWifiModalOpen}
        onClose={() => setIsWifiModalOpen(false)}
        branchName={branchData.branchName}
        branchCode={branchData.branchCode}
        managerName={branchData.managerName}
        managerPhone={branchData.phone}
        initialSsid={wifiConfig.ssid}
        initialPassword={wifiConfig.password}
        initialSecurity={wifiConfig.security}
        initialFrequency={branchData.wifiFrequency}
        isSaving={isSaving}
        onUpdateWifi={async (updated) => {
          const ok = await saveWifiSettings(updated);
          if (ok) {
            setWifiConfig(updated);
          }
          return ok;
        }}
      />
    </div>
  );
}

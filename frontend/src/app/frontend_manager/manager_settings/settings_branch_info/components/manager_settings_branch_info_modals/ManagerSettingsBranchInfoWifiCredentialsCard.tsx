'use client';

import type { WifiQrSecurity } from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoWifiQr';
import { Check, Copy, Edit3, Eye, EyeOff, Radio } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

interface ManagerSettingsBranchInfoWifiCredentialsCardProps {
  ssid: string;
  setSsid: (val: string) => void;
  password: string;
  setPassword: (val: string) => void;
  security: WifiQrSecurity;
  setSecurity: (val: WifiQrSecurity) => void;
  frequency?: string;
  showPassword: boolean;
  setShowPassword: (val: boolean) => void;
  isEditing: boolean;
  setIsEditing: (val: boolean) => void;
  isSaving?: boolean;
  copiedKey: string | null;
  onCopy: (text: string, label: string, key: string) => void;
  onSaveEdit: (e: React.FormEvent) => void;
  onResetEdit: () => void;
}

/** Active Wi-Fi credential inspection and inline credential editor panel for standee modal. */
export function ManagerSettingsBranchInfoWifiCredentialsCard({
  ssid,
  setSsid,
  password,
  setPassword,
  security,
  setSecurity,
  frequency,
  showPassword,
  setShowPassword,
  isEditing,
  setIsEditing,
  isSaving = false,
  copiedKey,
  onCopy,
  onSaveEdit,
  onResetEdit,
}: ManagerSettingsBranchInfoWifiCredentialsCardProps) {
  const tUi = useTranslations('manager.manager_branch_info.ui');

  return (
    <div className="rounded-xl border border-border bg-card p-3.5 space-y-2.5">
      <div className="flex items-center justify-between border-b border-border pb-2">
        <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
          <Radio size={13} className="text-warning" />
          <span>{tUi('active_wifi_credentials')}</span>
        </span>
        <button
          type="button"
          data-testid="manager_settings_branch_info-modal-btn-edit-wifi"
          onClick={() => setIsEditing(!isEditing)}
          disabled={isSaving}
          className="min-h-11 px-2 text-xs text-warning hover:opacity-80 font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <Edit3 size={12} />
          <span>{isEditing ? tUi('cancel_edit') : tUi('edit_credentials')}</span>
        </button>
      </div>

      {!isEditing ? (
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-surface border border-border">
            <div className="min-w-0">
              <span className="text-xs text-text-secondary block">{tUi('wifi_ssid')}</span>
              <span className="font-mono font-bold text-warning text-xs truncate block">{ssid || '—'}</span>
            </div>
            <button
              type="button"
              data-testid="manager_settings_branch_info-modal-btn-copy-ssid"
              disabled={!ssid.trim()}
              onClick={() => onCopy(ssid, tUi('wifi_ssid'), 'modal_ssid')}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary border border-border motion-safe:transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
              title={tUi('copy_ssid')}
              aria-label={tUi('copy_ssid')}
            >
              {copiedKey === 'modal_ssid' ? <Check size={14} className="text-success" /> : <Copy size={14} />}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-surface border border-border">
            <div className="min-w-0">
              <span className="text-xs text-text-secondary block">{tUi('wifi_password')}</span>
              <span className="font-mono font-bold text-text-primary text-xs truncate block">
                {!password
                  ? (security === 'nopass' ? tUi('wifi_open_network_label') : '—')
                  : showPassword
                    ? password
                    : '••••••••••••'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="manager_settings_branch_info-modal-btn-toggle-password"
                disabled={!password}
                onClick={() => setShowPassword(!showPassword)}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary border border-border motion-safe:transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                title={showPassword ? tUi('hide_password') : tUi('show_password')}
                aria-label={showPassword ? tUi('hide_password') : tUi('show_password')}
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
              <button
                type="button"
                data-testid="manager_settings_branch_info-modal-btn-copy-password"
                disabled={!password}
                onClick={() => onCopy(password, tUi('wifi_password'), 'modal_pwd')}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary border border-border motion-safe:transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                title={tUi('copy_password')}
                aria-label={tUi('copy_password')}
              >
                {copiedKey === 'modal_pwd' ? <Check size={14} className="text-success" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary pt-1">
            <span>{tUi('security_label')}: <strong className="text-text-primary">{security}</strong></span>
            <span>{tUi('frequency_label')}: <strong className="text-text-primary">{frequency || '—'}</strong></span>
          </div>
        </div>
      ) : (
        <form onSubmit={onSaveEdit} className="space-y-3 pt-1">
          <div>
            <label htmlFor="branch-wifi-ssid" className="text-xs text-text-secondary font-semibold block mb-1">
              {tUi('wifi_ssid')} *
            </label>
            <input
              id="branch-wifi-ssid"
              name="wifiSsid"
              data-testid="manager_settings_branch_info-input-wifi-ssid"
              maxLength={120}
              type="text"
              value={ssid}
              onChange={(e) => setSsid(e.target.value)}
              className="w-full min-h-11 text-xs px-3 py-1.5 rounded-lg bg-surface border border-border-input text-text-primary focus:outline-hidden focus:border-primary font-mono"
              placeholder={tUi('wifi_ssid_placeholder')}
              required
            />
          </div>

          <div>
            <label htmlFor="branch-wifi-password" className="text-xs text-text-secondary font-semibold block mb-1">
              {tUi('wifi_password')}
            </label>
            <input
              id="branch-wifi-password"
              name="wifiPassword"
              data-testid="manager_settings_branch_info-input-wifi-password"
              maxLength={120}
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-11 text-xs px-3 py-1.5 rounded-lg bg-surface border border-border-input text-text-primary focus:outline-hidden focus:border-primary font-mono"
              placeholder={tUi('wifi_password_placeholder')}
            />
          </div>

          <div>
            <label htmlFor="branch-wifi-security" className="text-xs text-text-secondary font-semibold block mb-1">
              {tUi('security_encryption')}
            </label>
            <select
              id="branch-wifi-security"
              name="wifiSecurity"
              data-testid="manager_settings_branch_info-select-wifi-security"
              value={security}
              onChange={(e) => {
                const nextSec = e.target.value as WifiQrSecurity;
                setSecurity(nextSec);
                if (nextSec === 'nopass') setPassword('');
              }}
              className="w-full min-h-11 text-xs px-3 py-1.5 rounded-lg bg-surface border border-border-input text-text-primary focus:outline-hidden focus:border-primary"
            >
              <option value="WPA">WPA</option>
              <option value="WPA2">WPA2</option>
              <option value="WPA3">WPA3</option>
              <option value="WEP">WEP</option>
              <option value="nopass">{tUi('security_open')}</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onResetEdit}
              disabled={isSaving}
              className="min-h-11 px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover text-text-secondary text-xs font-semibold border border-border cursor-pointer disabled:opacity-50"
            >
              {tUi('cancel')}
            </button>
            <button
              type="submit"
              data-testid="manager_settings_branch_info-modal-btn-save-wifi"
              disabled={isSaving}
              className="min-h-11 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover border border-primary text-on-primary text-xs font-bold cursor-pointer shadow-md motion-safe:transition-all disabled:opacity-50"
            >
              {isSaving ? tUi('saving') : tUi('apply_update_qr')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

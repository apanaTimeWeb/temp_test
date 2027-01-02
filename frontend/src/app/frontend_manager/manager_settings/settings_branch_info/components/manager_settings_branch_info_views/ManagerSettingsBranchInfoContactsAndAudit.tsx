'use client';

import { MANAGER_SETTINGS_BRANCH_INFO_ROUTES } from '@/app/frontend_manager/manager_settings/settings_branch_info/config/manager_settings_branch_info.url_config';
import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { formatBranchInfoDate } from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoFormatting';
import { ArrowUpRight, Calendar, Clock, History, LifeBuoy, Mail, Phone, PhoneCall, User } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '—';
  const parts = trimmed.split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => {
      if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
        const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
        return Array.from(seg.segment(part))[0]?.segment ?? '';
      }
      return Array.from(part)[0] ?? '';
    })
    .join('')
    .toUpperCase() || '—';
}

/** Branch contact channels and manager administration audit summary cards. */
export function ManagerSettingsBranchInfoContactsAndAudit({ branchData }: { branchData: ManagerSettingsBranchInfoDraft }) {
  const tUi = useTranslations('manager.manager_branch_info.ui');
  const locale = useLocale();
  const branchEmail = branchData.email.trim();
  const supportEmail = branchData.supportEmail.trim();

  return (
    <>
      <div
        data-testid="manager_settings_branch_info-contacts-card"
        className="mgr-branch-card-surface rounded-xl border p-4 space-y-3.5 shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-border pb-2.5">
          <div className="flex items-center gap-2">
            <PhoneCall size={15} className="text-info" />
            <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider">
              {tUi('section_support_contact')}
            </h3>
          </div>
          <span className="text-xs font-semibold text-success">{tUi('direct_lines')}</span>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-info-bg border border-info gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-info-bg text-info-text flex items-center justify-center shrink-0">
                <Phone size={13} />
              </div>
              <div className="min-w-0">
                <span className="text-xs text-text-secondary block">{tUi('phone_number')}</span>
                <span className="font-mono font-bold text-text-primary text-xs truncate block">{branchData.phone || '—'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-lg bg-primary-subtle border border-primary gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-primary-subtle text-text-primary flex items-center justify-center shrink-0">
                <Mail size={13} />
              </div>
              <div className="min-w-0">
                <span className="text-xs text-text-secondary block">{tUi('email_address')}</span>
                <span className="font-medium text-text-primary text-xs truncate block">{branchEmail || '—'}</span>
              </div>
            </div>
            {branchEmail ? (
              <a
                href={`mailto:${branchEmail}`}
                className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary-subtle hover:opacity-80 text-text-primary text-xs font-semibold motion-safe:transition-all shrink-0 cursor-pointer"
              >
                <span>{tUi('email_action')}</span>
                <ArrowUpRight size={12} />
              </a>
            ) : null}
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-lg bg-danger-bg border border-danger gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-danger-bg text-danger-text flex items-center justify-center shrink-0">
                <PhoneCall size={13} />
              </div>
              <div className="min-w-0">
                <span className="text-xs text-danger-text font-medium block">{tUi('support_phone')}</span>
                <span className="font-mono font-bold text-text-primary text-xs truncate block">{branchData.supportPhone || '—'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-lg bg-success-bg border border-success gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-success-bg text-success-text flex items-center justify-center shrink-0">
                <LifeBuoy size={13} />
              </div>
              <div className="min-w-0">
                <span className="text-xs text-success-text font-medium block">{tUi('support_email')}</span>
                <span className="font-medium text-text-primary text-xs truncate block">{supportEmail || '—'}</span>
              </div>
            </div>
            <Link
              href={MANAGER_SETTINGS_BRANCH_INFO_ROUTES.HELP_SUPPORT}
              data-testid="manager_settings_branch_info-link-help-support"
              className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-success-bg hover:opacity-80 text-success-text text-xs font-semibold motion-safe:transition-all shrink-0 cursor-pointer"
            >
              <span>{tUi('ticket_action')}</span>
              <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>
      </div>

      <div
        data-testid="manager_settings_branch_info-audit-card"
        className="mgr-branch-card-surface rounded-xl border p-4 space-y-3 shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-border pb-2">
          <div className="flex items-center gap-2">
            <User size={15} className="text-warning" />
            <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider">
              {tUi('section_audit_metadata')}
            </h3>
          </div>
          <span className="text-xs font-mono text-success font-semibold">{tUi('authorized_badge')}</span>
        </div>

        <div className="flex items-center gap-3 p-2.5 rounded-lg bg-card border border-border">
          <div className="w-9 h-9 rounded-full bg-warning-bg border border-warning text-warning-text flex items-center justify-center font-bold text-xs shrink-0">
            {getInitials(branchData.managerName)}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <span className="text-xs font-bold text-text-primary block truncate">{branchData.managerName || '—'}</span>
            <span className="text-xs text-text-secondary block mt-0.5">{tUi('designated_manager')}</span>
          </div>
        </div>

        <div className="space-y-1.5 text-xs pt-1">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="flex items-center gap-1.5">
              <Calendar size={12} className="text-warning" />
              <span>{tUi('establishment_date')}:</span>
            </span>
            <span className="font-semibold text-text-primary">{formatBranchInfoDate(branchData.establishmentDate, locale)}</span>
          </div>

          <div className="flex items-center justify-between text-text-secondary">
            <span className="flex items-center gap-1.5">
              <History size={12} className="text-primary-text" />
              <span>{tUi('profile_created_date')}:</span>
            </span>
            <span className="font-semibold text-text-primary">{formatBranchInfoDate(branchData.profileCreatedDate, locale)}</span>
          </div>

          <div className="flex items-center justify-between text-text-secondary">
            <span className="flex items-center gap-1.5">
              <Clock size={12} className="text-info" />
              <span>{tUi('last_updated_date')}:</span>
            </span>
            <span className="font-semibold text-text-primary">{formatBranchInfoDate(branchData.lastUpdatedDate, locale)}</span>
          </div>
        </div>
      </div>
    </>
  );
}

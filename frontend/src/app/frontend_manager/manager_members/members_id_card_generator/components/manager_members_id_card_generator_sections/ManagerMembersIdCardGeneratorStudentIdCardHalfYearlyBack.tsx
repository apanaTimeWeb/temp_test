'use client';
// RESPONSIBILITY: Render the HALF-YEARLY plan back ID card with live branch branding, rules, and gated Wi-Fi QR.
import { ManagerMembersIdCardGeneratorWifiQrSvg } from '@/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorQrSvgs';
import type { IdCardData } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorComponentTypes';

export interface ManagerMembersIdCardGeneratorStudentIdCardHalfYearlyBackProps {
  data: IdCardData;
  className?: string;
}

export const DEFAULT_LIBRARY_RULES = [
  'Strict silence in study zones',
  'ID card mandatory for entry',
  'Keep mobile phones on silent',
  'No outside food or drinks',
  'Non-transferable smart pass',
];

export function ManagerMembersIdCardGeneratorStudentIdCardHalfYearlyBack({
  data,
  className = '',
}: ManagerMembersIdCardGeneratorStudentIdCardHalfYearlyBackProps) {
  const rules = data.rules && data.rules.length > 0 ? data.rules : DEFAULT_LIBRARY_RULES;
  const brandName = (data.brandName ?? '').trim() || (data.branch ?? '').trim() || 'Library Branch';
  const helpdeskPhone = (data.helpdeskPhone ?? '').trim() || '—';
  const helpdeskEmail = (data.helpdeskEmail ?? '').trim();
  const batch = (data.batch ?? '').trim();
  const serial = (data.serial ?? '').trim() || `SN-${data.smartId}`;
  const currentYear = new Date().getFullYear();
  const isWifiEligible =
    data.status !== 'Blocked' &&
    data.status !== 'Expired' &&
    data.status !== 'Suspended' &&
    Boolean((data.wifiSsid ?? '').trim()) &&
    Boolean((data.wifiPassword ?? '').trim());

  return (
    <div
      className={`hy-card hy-card-back mgr-idcard ${className}`}
      id="student-id-card-back-print"
      data-testid="student-id-card-back"
    >
      <div className="hy-guilloche" aria-hidden="true" />
      <div className="hy-grain" aria-hidden="true" />
      <div className="hy-scan" aria-hidden="true" />
      <div className="hy-watermark" aria-hidden="true">LIB</div>
      <div className="hy-holo-patch" aria-hidden="true" />

      {/* Magnetic Stripe */}
      <div className="hy-mag-stripe" aria-hidden="true">
        <span className="hy-mag-stripe-text">◄ AUTHORIZED MEMBER · SECURITY STRIPE ►</span>
      </div>

      {/* Back Top Row */}
      <div className="hy-back-top">
        <div className="hy-back-brand-small">
          <div className="hy-back-brand-name">{brandName}</div>
          <div className="hy-back-serial">S/N {serial}</div>
        </div>
        <div className="hy-tier-badge">
          <span className="hy-tier-crown">💎</span>
          <span className="hy-tier-label">EMERALD</span>
        </div>
      </div>

      {/* Signature Strip */}
      <div className="hy-signature-strip">
        <span className="hy-sig-text">{brandName}</span>
        <span className="hy-sig-label">Authorized Signature</span>
      </div>

      {/* 2-col Content */}
      <div className="hy-back-content">
        <div className="hy-back-card">
          <div className="hy-back-card-title">📋 Library Rules</div>
          <ul className="hy-rules-list">
            {rules.slice(0, 5).map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </div>
        <div className="hy-back-card flex flex-col justify-between items-center text-center">
          <div className="hy-back-card-title hy-back-card-title-cyan w-full justify-center">
            <span>📶</span>
            <span>Study Wi-Fi Pass</span>
          </div>
          {isWifiEligible ? (
            <>
              <div className="w-[44px] h-[44px] p-1 mgr-idcard-qr-box rounded-md shadow-md flex items-center justify-center my-0.5">
                <ManagerMembersIdCardGeneratorWifiQrSvg ssid={data.wifiSsid} password={data.wifiPassword} />
              </div>
              <div className="flex flex-col items-center gap-0.5 leading-tight">
                <span className="mgr-idcard-2xs font-bold text-info">Scan to Auto-Connect</span>
                <span className="mgr-idcard-micro text-text-secondary font-mono truncate max-w-[130px]">{data.wifiSsid}</span>
              </div>
            </>
          ) : (
            <div className="my-auto leading-tight">
              <div className="mgr-idcard-2xs font-bold text-text-secondary" data-testid="id-card-wifi-disabled">
                {data.status === 'Blocked' || data.status === 'Expired' || data.status === 'Suspended'
                  ? 'Wi-Fi Disabled'
                  : 'Not Configured'}
              </div>
              <div className="mgr-idcard-micro text-text-secondary">Contact Desk</div>
            </div>
          )}
        </div>
      </div>

      {/* Back Bottom Footer */}
      <div className="hy-back-bottom">
        <div className="flex items-center gap-2 mgr-idcard-2xs text-text-secondary">
          <span className="font-semibold text-text-secondary">Desk:</span>
          <span className="font-mono text-success">{helpdeskPhone}</span>
          {helpdeskEmail ? (
            <>
              <span className="text-text-secondary">·</span>
              <span>{helpdeskEmail}</span>
            </>
          ) : null}
        </div>
        <div className="hy-copyright">
          <div><strong>© {currentYear} {brandName}</strong></div>
          <div>{batch ? `All Rights Reserved · ${batch}` : 'All Rights Reserved'}</div>
        </div>
      </div>

      <div className="hy-micro-footer" aria-hidden="true" />
    </div>
  );
}

export default ManagerMembersIdCardGeneratorStudentIdCardHalfYearlyBack;

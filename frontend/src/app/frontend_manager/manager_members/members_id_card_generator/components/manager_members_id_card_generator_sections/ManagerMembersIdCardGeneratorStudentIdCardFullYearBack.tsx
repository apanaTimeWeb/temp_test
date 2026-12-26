'use client';
// RESPONSIBILITY: Render the FULL YEAR / ANNUAL plan back ID card with live branch branding, rules, and gated Wi-Fi QR.
import { ManagerMembersIdCardGeneratorWifiQrSvg } from '@/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorQrSvgs';
import type { IdCardData } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorComponentTypes';

export interface ManagerMembersIdCardGeneratorStudentIdCardFullYearBackProps {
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

export function ManagerMembersIdCardGeneratorStudentIdCardFullYearBack({
  data,
  className = '',
}: ManagerMembersIdCardGeneratorStudentIdCardFullYearBackProps) {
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
      className={`fy-card fy-card-back mgr-idcard ${className}`}
      id="student-id-card-back-print"
      data-testid="student-id-card-back"
    >
      <div className="fy-guilloche" aria-hidden="true" />
      <div className="fy-silk" aria-hidden="true" />
      <div className="fy-scan" aria-hidden="true" />
      <div className="fy-uv-pattern" aria-hidden="true" />
      <div className="fy-watermark" aria-hidden="true">LIB</div>
      <div className="fy-holo-patch" aria-hidden="true">
        <div className="fy-holo-wave" />
      </div>

      {/* Magnetic Stripe */}
      <div className="fy-mag-stripe" aria-hidden="true">
        <span className="fy-mag-stripe-text">◄ VIP BLACK PLATINUM MEMBER · SECURITY PASS ►</span>
      </div>

      {/* Back Top Row */}
      <div className="fy-back-top">
        <div className="fy-back-brand-small">
          <div className="fy-back-brand-name">{brandName}</div>
          <div className="fy-back-serial">S/N {serial}</div>
        </div>
        <div className="fy-tier-badge">
          <span className="fy-tier-crown">💎</span>
          <span className="fy-tier-label">BLACK PLATINUM</span>
        </div>
      </div>

      {/* Signature Strip */}
      <div className="fy-signature-strip">
        <span className="fy-sig-text">{brandName}</span>
        <span className="fy-sig-label">Authorized Signature</span>
      </div>

      {/* 2-col Content */}
      <div className="fy-back-content">
        <div className="fy-back-card">
          <div className="fy-back-card-title">📋 Library Rules</div>
          <ul className="fy-rules-list">
            {rules.slice(0, 5).map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </div>
        <div className="fy-back-card flex flex-col justify-between items-center text-center">
          <div className="fy-back-card-title fy-back-card-title-cyan w-full justify-center">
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
      <div className="fy-back-bottom">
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
        <div className="fy-copyright">
          <div><strong>© {currentYear} {brandName}</strong></div>
          <div>{batch ? `All Rights Reserved · ${batch}` : 'All Rights Reserved'}</div>
        </div>
      </div>

      <div className="fy-micro-footer" aria-hidden="true" />
    </div>
  );
}

export default ManagerMembersIdCardGeneratorStudentIdCardFullYearBack;

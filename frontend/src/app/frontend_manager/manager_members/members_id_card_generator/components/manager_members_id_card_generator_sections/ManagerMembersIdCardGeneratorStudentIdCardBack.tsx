'use client';
// RESPONSIBILITY: Render the back side of student ID card containing library rules, live Wi-Fi QR (active members only), emergency contacts, and authorized signature seal.
import { ManagerMembersIdCardGeneratorWifiQrSvg } from '@/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorQrSvgs';
import type { IdCardData } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorComponentTypes';
import { FileText, Phone, ShieldCheck, Wifi } from 'lucide-react';

export interface ManagerMembersIdCardGeneratorStudentIdCardBackProps {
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

export function ManagerMembersIdCardGeneratorStudentIdCardBack({
  data,
  className = '',
}: ManagerMembersIdCardGeneratorStudentIdCardBackProps) {
  const rules = data.rules && data.rules.length > 0 ? data.rules : DEFAULT_LIBRARY_RULES;
  const brandName = (data.brandName ?? '').trim() || (data.branch ?? '').trim() || 'Library Branch';
  const branchLabel = (data.branch ?? '').trim() || '—';
  const isWifiEligible =
    data.status !== 'Blocked' &&
    data.status !== 'Expired' &&
    data.status !== 'Suspended' &&
    Boolean((data.wifiSsid ?? '').trim()) &&
    Boolean((data.wifiPassword ?? '').trim());
  const helpdeskPhone = (data.helpdeskPhone ?? '').trim() || '—';
  const emergencyPhone = (data.emergencyPhone ?? '').trim() || '—';

  return (
    <div
      className={`mgr-idcard mgr-idcard-back ${className}`}
      id="student-id-card-back-print"
      data-testid="student-id-card-back"
    >
      <div className="mgr-idcard-holo-lines" aria-hidden="true" />

      {/* Authentic CR-80 PVC Magnetic Stripe */}
      <div className="mgr-idcard-magstripe" aria-hidden="true">
        <span className="mgr-idcard-magstripe-code">ISO/IEC 7811 · SMART PASS</span>
      </div>

      {/* Header */}
      <div className="mgr-idcard-header">
        <div className="mgr-idcard-header-left">
          <div className="mgr-idcard-logo-icon">📚</div>
          <div>
            <div className="mgr-idcard-logo-text">{brandName}</div>
            <div className="mgr-idcard-branch-text font-semibold">📍 {branchLabel}</div>
          </div>
        </div>
        <div className="mgr-idcard-header-right">
          <div className="mgr-idcard-header-chip">RULES &amp; CONTACTS</div>
        </div>
      </div>

      {/* Back Card Body - Balanced 2-Column Layout */}
      <div className="mgr-idcard-body mgr-idcard-back-body flex flex-col justify-between flex-1">
        <div className="grid grid-cols-2 gap-2 flex-1 my-0.5 items-stretch">
          {/* Column 1: Library Rules & Emergency Desk */}
          <div className="p-1.5 rounded-lg bg-surface border border-border flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 mb-1 pb-1 border-b border-border">
                <FileText size={10} className="text-info shrink-0" />
                <span className="mgr-idcard-xs font-bold text-text-primary uppercase tracking-wider">
                  General Library Rules &amp; Code of Conduct
                </span>
              </div>
              <ol className="space-y-0.5 mgr-idcard-2xs text-text-secondary leading-snug pl-3 list-decimal font-medium">
                {rules.slice(0, 5).map((rule) => (
                  <li key={rule} className="marker:text-info marker:font-bold">
                    {rule}
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-1 mt-1 border-t border-border">
              <div className="flex items-center gap-1 text-success mb-0.5">
                <Phone size={8} />
                <span className="mgr-idcard-2xs font-extrabold uppercase tracking-wider text-text-primary">Emergency Desk</span>
              </div>
              <div className="flex items-center justify-between gap-1 text-xs text-text-secondary">
                <span className="truncate">Desk: <strong className="text-text-primary">{helpdeskPhone}</strong></span>
                <span className="truncate">Emg: <strong className="text-danger">{emergencyPhone}</strong></span>
              </div>
            </div>
          </div>

          {/* Column 2: Live Dedicated Wi-Fi Hotspot Pass */}
          <div className="p-1.5 rounded-lg bg-surface border border-info flex flex-col items-center justify-between text-center relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-0.5 bg-info" />

            <div className="flex items-center gap-1 text-info mb-0.5">
              <Wifi size={10} />
              <span className="mgr-idcard-xs font-extrabold uppercase tracking-wider text-text-primary">Study Wi-Fi</span>
            </div>

            {isWifiEligible ? (
              <>
                <div className="w-[52px] h-[52px] mgr-idcard-qr-box p-1 rounded-md shadow-md flex items-center justify-center my-0.5">
                  <ManagerMembersIdCardGeneratorWifiQrSvg ssid={data.wifiSsid} password={data.wifiPassword} />
                </div>
                <div className="leading-tight">
                  <div className="text-xs font-bold text-info tracking-wide">Scan to Connect</div>
                  <div className="mgr-idcard-micro text-text-secondary truncate max-w-[140px]">{data.wifiSsid}</div>
                </div>
              </>
            ) : (
              <div className="my-auto px-1 leading-tight">
                <div className="text-xs font-bold text-text-secondary" data-testid="id-card-wifi-disabled">
                  {data.status === 'Blocked' || data.status === 'Expired' || data.status === 'Suspended'
                    ? 'Wi-Fi Disabled'
                    : 'Not Configured'}
                </div>
                <div className="mgr-idcard-micro text-text-secondary mt-0.5">Contact Desk</div>
              </div>
            )}
          </div>
        </div>

        {/* Section 3: Official Seal & Authorized Signatory */}
        <div className="pt-1 border-t border-border flex items-center justify-between gap-2 text-text-secondary">
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-full border border-success bg-success-bg flex items-center justify-center text-success shrink-0 shadow-sm">
              <ShieldCheck size={11} />
            </div>
            <div className="leading-tight">
              <div className="text-xs font-extrabold uppercase text-success">Official Seal</div>
              <div className="mgr-idcard-micro text-text-secondary">{brandName}</div>
            </div>
          </div>

          <div className="text-right leading-tight">
            <div className="w-16 border-b border-dashed border-border mb-0.5 ml-auto" />
            <div className="text-xs font-bold uppercase text-text-secondary tracking-wider">Authorized Signatory</div>
            <div className="mgr-idcard-micro text-text-secondary font-mono">#{data.smartId} · Seat {data.seat}</div>
          </div>
        </div>
      </div>

      <div className="mgr-idcard-stripe" aria-hidden="true" />
    </div>
  );
}
export default ManagerMembersIdCardGeneratorStudentIdCardBack;

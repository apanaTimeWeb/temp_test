'use client';
// RESPONSIBILITY: Render today's member birthdays from live API data with PII phone masking and WhatsApp wish trigger.

import type { ManagerDashboardOverviewBirthdayWidgetProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import type { ManagerDashboardOverviewBirthdayStudent } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';
import { maskManagerDashboardPhone } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewUtilities';
import { displayValue } from '@/lib/display_value';
import { recordManualWhatsappDispatchAsync } from '@/lib/whatsapp-log';
import { Cake, Check, MessageSquare, Phone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from '@/lib/toast';

const DEFAULT_COUNTRY_CODE = '91';
const LOCAL_PHONE_LEN = 10;
const LEADING_ZERO_LEN = 11;

function getGraphemeInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '—';
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(seg.segment(trimmed), (entry) => entry.segment).slice(0, 2).join('').toUpperCase();
  }
  return Array.from(trimmed).slice(0, 2).join('').toUpperCase();
}

export function ManagerDashboardOverviewBirthdayWidget({
  birthdays = [],
  branchId,
}: ManagerDashboardOverviewBirthdayWidgetProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');
  const [wishedIds, setWishedIds] = useState<Record<string, boolean>>({});

  const handleSendWish = async (student: ManagerDashboardOverviewBirthdayStudent) => {
    let digits = (student.phone || '').replace(/\D/g, '');
    if (digits.length === LEADING_ZERO_LEN && digits.startsWith('0')) digits = digits.slice(1);
    if (digits.length < LOCAL_PHONE_LEN) {
      toast.error(tManagerUi('birthdays_invalid_phone', { name: student.name }), {
        id: `manager-birthday-invalid-phone-${student.id}`,
      });
      return;
    }
    const rawGreeting = tManagerUi('birthdays_greeting_message', { name: student.name });
    const greeting = encodeURIComponent(rawGreeting);
    const targetPhone = digits.length === LOCAL_PHONE_LEN ? `${DEFAULT_COUNTRY_CODE}${digits}` : digits;
    const popup = window.open(`https://wa.me/${targetPhone}?text=${greeting}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    setWishedIds((prev) => ({ ...prev, [student.id]: true }));
    const saved = await recordManualWhatsappDispatchAsync({
      recipientPhone: targetPhone,
      messageContent: rawGreeting,
      messageType: 'birthday',
      memberId: student.id,
      ...(branchId ? { branchId } : {}),
    });
    if (!saved) {
      toast.warning(tManagerUi('birthdays_audit_log_failed', { name: student.name }), {
        id: `manager-birthday-audit-warn-${student.id}`,
      });
      return;
    }
    toast.success(tManagerUi('birthdays_wish_sent', { name: student.name }), {
      id: `manager-birthday-wish-${student.id}`,
    });
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-base">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-warning-bg border border-border text-warning-text flex items-center justify-center font-bold">
            <Cake size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-bold text-text-primary text-section-title flex flex-wrap items-center gap-2">
              <span>{tManagerUi('birthdays_title')}</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-badge font-semibold bg-success-bg text-success-text border border-border">
                <Cake size={18} strokeWidth={2} aria-hidden="true" />
                {tManagerUi('birthdays_celebrating_count', { count: birthdays.length })}
              </span>
            </h3>
            <p className="text-caption text-text-secondary mt-0.5">{tManagerUi('birthdays_subtitle')}</p>
          </div>
        </div>
      </div>

      {birthdays.length === 0 ? (
        <p className="py-4 text-center text-caption text-text-secondary" role="status">
          {tManagerUi('birthdays_empty')}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {birthdays.map((student) => {
            const isWished = Boolean(wishedIds[student.id]);
            return (
              <div
                key={student.id}
                className="p-4 rounded-lg bg-card border border-border hover:border-primary shadow-card flex flex-col justify-between gap-3.5 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-1"
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-full bg-primary text-on-primary font-black text-body flex items-center justify-center shrink-0">
                    {getGraphemeInitials(student.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-text-primary truncate">{displayValue(student.name)}</p>
                    <p className="text-badge text-text-secondary truncate">
                      {displayValue(student.smartId)} • {displayValue(student.seat)}
                    </p>
                    <p className="text-badge text-text-secondary flex items-center gap-1 mt-1">
                      <Phone size={18} strokeWidth={2} aria-hidden="true" />
                      <span>{displayValue(maskManagerDashboardPhone(student.phone))}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => { void handleSendWish(student); }}
                  disabled={isWished}
                  className="inline-flex items-center justify-center gap-1.5 min-h-11 w-full rounded-md bg-social-whatsapp text-on-primary text-caption font-bold px-3 py-2 motion-safe:transition-colors motion-safe:duration-fast disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  {isWished ? (
                    <>
                      <Check size={18} strokeWidth={2} aria-hidden="true" />
                      <span>{tManagerUi('birthdays_wished')}</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare size={18} strokeWidth={2} aria-hidden="true" />
                      <span>{tManagerUi('birthdays_send_wish')}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

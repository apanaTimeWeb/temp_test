'use client';
// RESPONSIBILITY: Display and filter all 10 mandated notification templates across Email, SMS, and WhatsApp with Cyber-Luxury styling.
// FLOW: SuperadminCommunicationNotificationCenterMain -> TemplatesView -> Template detail modal.

import { useState } from 'react';
import {
  FileText,
  Mail,
  MessageSquare,
  PhoneCall,
  CheckCircle2,
  Edit3,
} from 'lucide-react';
import { useSuperadminTemplatesQuery } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';
import { useSuperadminCommunicationNotificationCenterStore } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/state/useSuperadminCommunicationNotificationCenterStore';
import { NOTIFICATION_PRIORITY_CONFIG } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/constants/SuperadminCommunicationNotificationCenterNotificationConstants';
import type {
  NotificationChannel,
  NotificationTemplate,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';

export function SuperadminCommunicationNotificationCenterTemplatesView() {
  const { data: templates, isLoading, isError, refetch } = useSuperadminTemplatesQuery();
  const { setSelectedTemplate, setIsTemplateModalOpen } = useSuperadminCommunicationNotificationCenterStore();
  const [channelFilter, setChannelFilter] = useState<NotificationChannel | 'ALL'>('ALL');

  const filteredTemplates = templates?.filter((tmpl) => {
    if (channelFilter !== 'ALL' && !tmpl.supportedChannels.includes(channelFilter)) return false;
    return true;
  }) ?? [];

  const handleEdit = (tmpl: NotificationTemplate) => {
    setSelectedTemplate(tmpl);
    setIsTemplateModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-56 rounded-2xl bg-surface border border-border motion-safe:animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 rounded-2xl bg-danger-bg border border-border text-center space-y-3" role="alert">
        <p className="text-sm font-semibold text-danger-text">Failed to load notification templates</p>
        <button
          type="button"
          onClick={() => { void refetch(); }}
          className="inline-flex min-h-11 items-center px-4 py-2 rounded-xl bg-surface border border-border text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-all"
        >
          Retry Fetch
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Channel Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-2xl sm:rounded-3xl bg-card border border-border shadow-card">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-text-primary flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary-subtle border border-border text-primary-text">
              <FileText className="w-4 h-4" />
            </div>
            <span>Master Multi-Channel Template Library (10 Mandated)</span>
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            Standardized message templates for system lifecycle events, reminders, and platform broadcasts.
          </p>
        </div>

        {/* Channel Filter Pills */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface border border-border shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setChannelFilter('ALL')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all ${
              channelFilter === 'ALL'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            All Channels
          </button>
          <button
            type="button"
            onClick={() => setChannelFilter('EMAIL')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all flex items-center gap-1.5 ${
              channelFilter === 'EMAIL'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <Mail className={`w-3.5 h-3.5 ${channelFilter === 'EMAIL' ? 'text-on-primary' : 'text-info-text'}`} />
            <span>Email</span>
          </button>
          <button
            type="button"
            onClick={() => setChannelFilter('SMS')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all flex items-center gap-1.5 ${
              channelFilter === 'SMS'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <MessageSquare className={`w-3.5 h-3.5 ${channelFilter === 'SMS' ? 'text-on-primary' : 'text-success-text'}`} />
            <span>SMS</span>
          </button>
          <button
            type="button"
            onClick={() => setChannelFilter('WHATSAPP')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all flex items-center gap-1.5 ${
              channelFilter === 'WHATSAPP'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <PhoneCall className={`w-3.5 h-3.5 ${channelFilter === 'WHATSAPP' ? 'text-on-primary' : 'text-primary-text'}`} />
            <span>WhatsApp</span>
          </button>
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredTemplates.map((tmpl) => {
          const priorityConfig = NOTIFICATION_PRIORITY_CONFIG[tmpl.defaultPriority] ?? NOTIFICATION_PRIORITY_CONFIG.NORMAL;

          return (
            <div
              key={tmpl.id}
              className="p-5 rounded-2xl bg-card border border-border hover:border-border-focus shadow-card motion-safe:transition-all flex flex-col justify-between space-y-4 group"
              data-testid={`template-card-${tmpl.id}`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold text-text-primary group-hover:text-primary-text motion-safe:transition-colors">
                        {tmpl.name}
                      </h3>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${priorityConfig.badgeClass}`}>
                        {priorityConfig.label} Priority
                      </span>
                    </div>
                    <p className="text-xs text-primary-text uppercase font-mono mt-0.5 tracking-wider">
                      {tmpl.category}
                    </p>
                  </div>

                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-border flex items-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3 h-3 text-success-text" /> Active
                  </span>
                </div>

                <p className="text-xs text-text-secondary mt-2.5 leading-relaxed">
                  {tmpl.description}
                </p>

                {/* Channel Badges & Details */}
                <div className="mt-4 flex items-center gap-2 flex-wrap">
                  {tmpl.supportedChannels.map((channel) => (
                    <span
                      key={channel}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-surface border border-border text-text-primary flex items-center gap-1.5"
                    >
                      {channel === 'EMAIL' && <Mail className="w-3.5 h-3.5 text-info-text" />}
                      {channel === 'SMS' && <MessageSquare className="w-3.5 h-3.5 text-success-text" />}
                      {channel === 'WHATSAPP' && <PhoneCall className="w-3.5 h-3.5 text-primary-text" />}
                      <span>{channel}</span>
                      {channel === 'SMS' && tmpl.channelTemplates.sms.dltTemplateId && (
                        <span className="text-xs text-text-secondary font-mono bg-card px-1.5 py-0.5 rounded border border-border">
                          DLT
                        </span>
                      )}
                      {channel === 'WHATSAPP' && tmpl.channelTemplates.whatsapp.metaTemplateStatus === 'APPROVED' && (
                        <span className="text-xs text-success-text font-bold">✓ Approved</span>
                      )}
                    </span>
                  ))}
                </div>

                {/* Dynamic Parameters Chips */}
                <div className="mt-4">
                  <p className="text-xs text-text-secondary font-bold uppercase tracking-wider mb-1.5">
                    Dynamic Parameters:
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {tmpl.variables.map((variable) => (
                      <span
                        key={variable}
                        className="px-2.5 py-0.5 rounded-md text-xs font-mono bg-primary-subtle text-primary-text border border-border"
                      >
                        {`{{${variable}}}`}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-xs text-text-secondary">
                  Updated: <strong className="text-text-primary">{tmpl.lastModified}</strong> by {tmpl.modifiedBy}
                </span>

                <button
                  type="button"
                  onClick={() => handleEdit(tmpl)}
                  className="min-h-11 px-3.5 py-2 rounded-xl bg-primary-subtle hover:opacity-90 text-primary-text border border-border text-xs font-semibold motion-safe:transition-all flex items-center gap-1.5 cursor-pointer motion-safe:active:scale-95"
                  data-testid={`edit-template-btn-${tmpl.id}`}
                >
                  <Edit3 className="w-3.5 h-3.5 text-primary-text" />
                  <span>Inspect & Edit</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

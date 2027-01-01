'use client';

import React from 'react';
import { Download, FileCheck, FileText, Lock, Paperclip, Plus, User, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { fetchSupportTicketAttachmentBlob } from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import type {
  SuperadminSupportTicket,
  SuperadminSupportTicketAttachment,
  SuperadminSupportTicketEscalation,
  SuperadminSupportTicketPriority,
  SuperadminSupportTicketResolution,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';

interface SuperadminSupportTicketsDetailTabsProps {
  activeTab: 'internal_notes' | 'attachments' | 'sla_escalation';
  internalNotes: Array<{ id: string; author: string; timestamp: string; note: string }>;
  attachments: SuperadminSupportTicketAttachment[];
  newAttachmentName: string;
  setNewAttachmentName: (val: string) => void;
  onAddAttachment: () => void;
  tkt: SuperadminSupportTicket;
  priority: SuperadminSupportTicketPriority;
  escalation: SuperadminSupportTicketEscalation;
  resolution: SuperadminSupportTicketResolution;
  t: (key: string, values?: Record<string, string | number>) => string;
}

export default function SuperadminSupportTicketsDetailTabs({
  activeTab,
  internalNotes,
  attachments,
  newAttachmentName,
  setNewAttachmentName,
  onAddAttachment,
  tkt,
  priority,
  escalation,
  resolution,
  t,
}: SuperadminSupportTicketsDetailTabsProps) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
      {/* TAB 2: CONFIDENTIAL INTERNAL NOTES */}
      {activeTab === 'internal_notes' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl border border-warning bg-warning-bg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock size={15} className="text-warning-text" />
              <span className="text-xs font-bold text-warning-text">
                Confidential Internal Staff Notes (Hidden from Library Admin)
              </span>
            </div>
            <span className="text-xs text-warning-text font-mono">Restricted Access</span>
          </div>

          <div className="space-y-3">
            {internalNotes.map((note) => (
              <div
                key={note.id}
                className="p-3.5 rounded-xl border border-warning bg-card shadow-sm space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-warning-text flex items-center gap-1.5">
                    <User size={12} />
                    {note.author}
                  </span>
                  <span className="text-text-secondary font-mono text-xs">{note.timestamp}</span>
                </div>
                <p className="text-xs text-text-primary leading-relaxed whitespace-pre-wrap">{note.note}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ATTACHMENTS */}
      {activeTab === 'attachments' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
              <Paperclip size={15} className="text-info-text" />
              <span>Attached Diagnostic Files & Logs</span>
            </h3>
          </div>

          <div className="p-3.5 rounded-xl border border-border bg-surface flex flex-col sm:flex-row items-center gap-3">
            <input id="sup-support-tickets-detail-tabs-new-attachment-name" name="sup-support-tickets-detail-tabs-new-attachment-name" maxLength={100}
              type="text"
              placeholder="Enter file name (e.g. gateway_trace.log, screenshot.png)"
              value={newAttachmentName}
              onChange={(e) => setNewAttachmentName(e.target.value)}
              className="flex-1 rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary outline-none focus:border-border-focus w-full"
            />
            <button
              type="button"
              onClick={onAddAttachment}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary text-xs font-bold text-on-primary motion-safe:transition-all cursor-pointer shrink-0"
            >
              <Plus size={14} />
              <span>{t('COPY.UPLOAD_ATTACHMENT')}</span>
            </button>
          </div>

          <div className="grid gap-2.5">
            {attachments.map((att) => (
              <div
                key={`${att.name}-${att.uploadedAt}`}
                className="p-3.5 rounded-xl border border-border bg-card hover:border-border-focus flex items-center justify-between motion-safe:transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-info-bg text-info-text">
                    <FileText size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-text-primary truncate">{att.name}</p>
                    <p className="text-xs text-text-secondary">
                      {att.size} • Uploaded {att.uploadedAt}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void fetchSupportTicketAttachmentBlob(tkt.id).then((blob) => {
                      if (!blob) {
                        toast.error(`Attachment "${att.name}" is not available for download on the server.`, {
                          id: `superadmin:support_tickets:download:${att.name}`,
                        });
                        return;
                      }
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = att.name || 'attachment';
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                    });
                  }}
                  className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-info bg-info-bg hover:bg-surface-hover text-info-text text-xs font-semibold motion-safe:transition-all cursor-pointer shrink-0"
                >
                  <Download size={12} />
                  <span>{t('COPY.DOWNLOAD_FILE')}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SLA TRACKING & ESCALATION */}
      {activeTab === 'sla_escalation' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl border border-border bg-surface">
              <span className="text-xs font-bold text-text-secondary block mb-1">Target SLA Duration</span>
              <span className="text-lg font-extrabold text-primary-text font-mono">{tkt.slaTargetHours || 4} Hours</span>
              <span className="text-xs text-text-secondary block mt-1">Based on priority {priority}</span>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-surface">
              <span className="text-xs font-bold text-text-secondary block mb-1">Time Elapsed</span>
              <span className="text-lg font-extrabold text-text-primary font-mono">{tkt.age}</span>
              <span className="text-xs text-text-secondary block mt-1">Opened {tkt.age} ago</span>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-surface">
              <span className="text-xs font-bold text-text-secondary block mb-1">SLA Compliance State</span>
              <span className={`text-lg font-extrabold font-mono ${tkt.slaBreach ? 'text-danger-text' : 'text-success-text'}`}>
                {tkt.slaBreach ? 'BREACHED' : 'IN SPEC'}
              </span>
              <span className="text-xs text-text-secondary block mt-1">{tkt.slaRemaining || 'Nominal tracking'}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-danger bg-card space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-danger-text flex items-center gap-2">
                <Zap size={14} className="text-danger-text" />
                <span>{t('COPY.ESCALATION_DETAILS')}</span>
              </h3>
              <span
                className={`px-2 py-0.5 rounded-md text-xs font-bold border ${
                  escalation.isEscalated ? 'bg-danger-bg border-danger text-danger-text' : 'bg-surface border-border text-text-secondary'
                }`}
              >
                {escalation.isEscalated ? 'Tier-2 Escalated' : 'Tier-1 Standard'}
              </span>
            </div>

            {escalation.isEscalated ? (
              <div className="space-y-1.5 text-xs text-text-primary">
                <p>
                  <strong>Escalated To:</strong> <span className="text-danger-text">{escalation.escalatedTo}</span>
                </p>
                <p>
                  <strong>Escalated At:</strong> <span className="font-mono text-text-secondary">{escalation.escalatedAt}</span>
                </p>
                <p>
                  <strong>Reason:</strong> <span>{escalation.reason}</span>
                </p>
              </div>
            ) : (
              <p className="text-xs text-text-secondary">
                This ticket is currently managed under Tier-1 Support. Click &quot;Escalate Ticket&quot; above if specialized architecture, security, or payment ops intervention is required.
              </p>
            )}
          </div>

          {resolution.resolvedAt && (
            <div className="p-4 rounded-xl border border-success bg-card space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-success-text flex items-center gap-2">
                  <FileCheck size={14} className="text-success-text" />
                  <span>{t('COPY.RESOLUTION_DETAILS')}</span>
                </h3>
                <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-success-bg border border-success text-success-text">
                  Resolved {resolution.resolvedAt}
                </span>
              </div>
              <div className="space-y-1.5 text-xs text-text-primary">
                <p>
                  <strong>Resolved By:</strong> <span className="text-success-text">{resolution.resolvedBy}</span>
                </p>
                <p>
                  <strong>Resolution Notes:</strong> <span>{resolution.notes}</span>
                </p>
                {resolution.rootCause && (
                  <p>
                    <strong>Root Cause:</strong> <span className="text-text-secondary">{resolution.rootCause}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

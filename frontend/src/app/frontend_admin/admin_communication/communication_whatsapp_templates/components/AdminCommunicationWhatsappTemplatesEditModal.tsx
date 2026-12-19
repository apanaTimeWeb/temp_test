'use client';

import {
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS,
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_VARIABLES,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/constants/AdminCommunicationWhatsappTemplatesConstants';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { CheckCircle2, MessageSquare, X } from 'lucide-react';

export interface AdminCommunicationWhatsappTemplatesEditModalProps {
  showEditModal: boolean;
  setShowEditModal: (open: boolean) => void;
  editingTemplate: AdminCommunicationWhatsappTemplate | null;
  formTitle: string;
  setFormTitle: (val: string) => void;
  formCategory: string;
  setFormCategory: (val: string) => void;
  formTrigger: string;
  setFormTrigger: (val: string) => void;
  formBody: string;
  setFormBody: (val: string | ((prev: string) => string)) => void;
  formDispatchMode: 'auto_api_single' | 'manual_free_web';
  setFormDispatchMode: (val: 'auto_api_single' | 'manual_free_web') => void;
  isSaving?: boolean;
  onSaveTemplate: () => void;
}

export function AdminCommunicationWhatsappTemplatesEditModal({
  showEditModal,
  setShowEditModal,
  editingTemplate,
  formTitle,
  setFormTitle,
  formCategory,
  setFormCategory,
  formTrigger,
  setFormTrigger,
  formBody,
  setFormBody,
  formDispatchMode,
  setFormDispatchMode,
  isSaving = false,
  onSaveTemplate,
}: AdminCommunicationWhatsappTemplatesEditModalProps) {
  if (!showEditModal) return null;

  return (
    <Dialog open onOpenChange={setShowEditModal}>
      <DialogContent className="relative w-full max-w-lg rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <DialogTitle className="text-base font-bold text-text-primary flex items-center gap-2">
            <MessageSquare size={16} className="text-success-text" />
            <span>{editingTemplate ? 'Edit WhatsApp Template' : 'Create WhatsApp Template'}</span>
          </DialogTitle>
          <button
            type="button"
            onClick={() => setShowEditModal(false)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl p-1.5 text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        <DialogDescription className="text-xs text-text-secondary">
          Customize WhatsApp communication template text and dynamic replacement variables.
        </DialogDescription>
        <div className="space-y-3.5">
          <div>
            <label htmlFor="wa-template-title" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
              Template Title
            </label>
            <input
              id="wa-template-title"
              maxLength={100}
              type="text"
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              placeholder="e.g. Fee Due Notice, Seat Expiry Warning"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="wa-template-category" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                Category
              </label>
              <input
                id="wa-template-category"
                maxLength={100}
                type="text"
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                placeholder="e.g. Finance, Announcements"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="wa-template-trigger" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                Trigger Event
              </label>
              <input
                id="wa-template-trigger"
                maxLength={100}
                type="text"
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                placeholder="e.g. 3 days before expiry"
                value={formTrigger}
                onChange={(e) => setFormTrigger(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="wa-template-dispatch-mode" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
              Dispatch Mode
            </label>
            <select
              id="wa-template-dispatch-mode"
              value={formDispatchMode}
              onChange={(e) => setFormDispatchMode(e.target.value as 'auto_api_single' | 'manual_free_web')}
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <option value="manual_free_web">WhatsApp Web (Free)</option>
              <option value="auto_api_single">Server API (1x Auto)</option>
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="wa-template-body" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Template Body
              </label>
              <span className="text-xs font-mono text-text-secondary">
                {formBody.length} / {ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS} chars
              </span>
            </div>
            <textarea
              id="wa-template-body"
              maxLength={ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS}
              rows={6}
              className="w-full rounded-xl border border-border bg-input p-3 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus font-sans leading-relaxed resize-none"
              placeholder="Write your template message. Use tokens like {name}, {seat}, {duedate}..."
              value={formBody}
              onChange={(e) => setFormBody(e.target.value)}
            />
          </div>
          <div>
            <span className="block text-xs font-medium text-text-secondary mb-1.5">
              Click token to insert:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_VARIABLES.map((token) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => setFormBody((prev) => `${prev} ${token}`)}
                  className="min-h-9 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-mono text-info-text hover:bg-info-bg hover:border-info focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors"
                  title={`Insert ${token}`}
                >
                  {token}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => setShowEditModal(false)}
            className="min-h-11 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={onSaveTemplate}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-4 py-2 text-xs font-semibold text-on-success shadow-lg hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCircle2 size={13} />
            <span>{editingTemplate ? 'Save Changes' : 'Create Template'}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export default AdminCommunicationWhatsappTemplatesEditModal;

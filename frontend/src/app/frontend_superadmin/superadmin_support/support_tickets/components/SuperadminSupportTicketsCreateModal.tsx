'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Ticket, FileText } from 'lucide-react';
import type { SuperadminSupportTicket, SuperadminSupportTicketCategory, SuperadminSupportTicketPriority } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';
import { SUPERADMIN_SUPPORT_TICKET_TYPES } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import SuperadminSupportTicketsCreateContactFields from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsCreateContactFields';

interface SuperadminSupportTicketsCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateTicket: (ticket: SuperadminSupportTicket) => void;
}

export default function SuperadminSupportTicketsCreateModal({
  isOpen,
  onClose,
  onCreateTicket,
}: SuperadminSupportTicketsCreateModalProps) {
  const [tenant, setTenant] = useState('');
  const [contact, setContact] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SuperadminSupportTicketCategory>('Technical issue');
  const [priority, setPriority] = useState<SuperadminSupportTicketPriority>('Medium');
  const [desc, setDesc] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mounted, setMounted] = useState(false);

  useModalScrollLock(isOpen);

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!tenant.trim()) newErrors.tenant = 'Library/Tenant name is required';
    if (!subject.trim()) newErrors.subject = 'Subject is required';
    if (!desc.trim()) newErrors.desc = 'Description is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const targetHours = priority === 'Urgent' ? 2 : priority === 'High' ? 4 : priority === 'Medium' ? 12 : 24;

    const ticketEntropy =
      globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 4).toUpperCase() ??
      String(Date.now()).slice(-4);
    const newTicket: SuperadminSupportTicket = {
      id: `TKT-${ticketEntropy}`,
      subject: subject.trim(),
      tenant: tenant.trim(),
      contact: contact.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      category,
      priority,
      status: 'Open',
      assignee: 'Unassigned',
      slaBreach: false,
      age: 'Just now',
      replies: 1,
      hasAttachment: false,
      desc: desc.trim(),
      slaTargetHours: targetHours,
      slaRemaining: `${targetHours}h 00m remaining`,
      messages: [
        {
          id: `msg-${Date.now()}-1`,
          sender: contact.trim() || tenant.trim(),
          role: 'tenant_admin',
          timestamp: 'Just now',
          text: desc.trim(),
        },
      ],
      internalNotes: [],
      attachmentsList: [],
      timeLimitedAccess: {
        hasActiveAccess: false,
      },
    };

    onCreateTicket(newTicket);
    onClose();
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-overlay-backdrop backdrop-blur-md overflow-y-auto motion-safe:animate-in fade-in motion-safe:duration-base"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-ticket-title"
        className="w-full max-w-xl rounded-2xl border border-border bg-overlay shadow-dialog flex flex-col max-h-[90vh] my-auto overflow-hidden text-text-primary motion-safe:animate-in zoom-in-95 motion-safe:duration-200 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Fixed at Top */}
        <div className="flex items-center justify-between border-b border-border p-4 sm:p-5 shrink-0 bg-surface">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary-subtle border border-primary-border flex items-center justify-center text-primary-text shrink-0">
              <Ticket size={20} />
            </div>
            <div>
              <h2 id="create-ticket-title" className="text-base sm:text-lg font-bold text-text-primary flex items-center gap-2">
                Log Support Ticket
              </h2>
              <p className="text-xs text-text-secondary">
                Log a software issue, branch request, billing discrepancy, or security ticket for a Library Admin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body - Scrollable Form Container */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden" noValidate>
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            <SuperadminSupportTicketsCreateContactFields
              tenant={tenant}
              setTenant={setTenant}
              contact={contact}
              setContact={setContact}
              phone={phone}
              setPhone={setPhone}
              email={email}
              setEmail={setEmail}
              errors={errors}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Category / Ticket Type */}
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                  Ticket Type (9 Categories)
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SuperadminSupportTicketCategory)}
                  className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none cursor-pointer"
                >
                  {SUPERADMIN_SUPPORT_TICKET_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                  Priority Level
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as SuperadminSupportTicketPriority)}
                  className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none cursor-pointer"
                >
                  <option value="Urgent">Urgent - Complete Blocker / Outage</option>
                  <option value="High">High - Major Feature Blocked</option>
                  <option value="Medium">Medium - Operational Blocker</option>
                  <option value="Low">Low - Normal Request / Question</option>
                </select>
              </div>
            </div>

            {/* Subject */}
            <div>
              <label htmlFor="support-ticket-subject" className="block text-xs font-semibold text-text-secondary mb-1.5 flex items-center gap-1.5">
                <FileText size={13} className="text-primary-text" />
                <span>Ticket Subject</span>
                <span className="text-danger-text">*</span>
              </label>
              <input id="support-ticket-subject" maxLength={100}
                type="text"
                placeholder="e.g. Biometric QR scanner not connecting after power outage"
                value={subject}
                aria-invalid={Boolean(errors.subject)}
                aria-describedby={errors.subject ? 'support-ticket-subject-error' : undefined}
                onChange={(e) => setSubject(e.target.value)}
                className={`w-full rounded-xl border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none motion-safe:transition-all ${errors.subject ? 'border-danger-border focus:border-danger-border' : 'border-border focus:border-border-focus'
                  }`}
              />
              {errors.subject && <p id="support-ticket-subject-error" role="alert" className="text-xs text-danger-text mt-1">{errors.subject}</p>}
            </div>

            {/* Description */}
            <div>
              <label htmlFor="support-ticket-desc" className="block text-xs font-semibold text-text-secondary mb-1.5">
                Issue Details & Steps to Reproduce <span className="text-danger-text">*</span>
              </label>
              <textarea id="support-ticket-desc" maxLength={1000}
                rows={4}
                placeholder="Describe the issue, device model, affected students/seats, and error messages..."
                value={desc}
                aria-invalid={Boolean(errors.desc)}
                aria-describedby={errors.desc ? 'support-ticket-desc-error' : undefined}
                onChange={(e) => setDesc(e.target.value)}
                className={`w-full rounded-xl border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none motion-safe:transition-all resize-none min-h-[90px] ${
                  errors.desc ? 'border-danger-border focus:border-danger-border' : 'border-border focus:border-border-focus'
                }`}
              />
              {errors.desc && <p id="support-ticket-desc-error" role="alert" className="text-xs text-danger-text mt-1">{errors.desc}</p>}
            </div>
          </div>

          {/* Actions - Fixed at Bottom */}
          <div className="flex items-center justify-end gap-3 p-4 border-t border-border bg-surface shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer motion-safe:active:scale-[0.97]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary text-xs font-bold text-on-primary hover:bg-primary shadow-card motion-safe:transition-all motion-safe:duration-150 cursor-pointer motion-safe:active:scale-[0.97] group"
            >
              <Plus size={15} strokeWidth={2.5} className="group-hover:scale-110 motion-safe:transition-transform" />
              <span>Create Ticket</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
}

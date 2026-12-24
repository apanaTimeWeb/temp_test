// RESPONSIBILITY: Leaf-local form panel for reporting a new security threat incident.
// FLOW: OperationsPanels -> SuperadminSecurityThreatsReportForm -> onSubmit callback

'use client';

import { useState, type FormEvent } from 'react';
import type {
  SecurityThreatCreateDto,
  SecurityThreatSeverityDto,
} from '@/app/frontend_superadmin/superadmin_security/security_threats/schemas/SuperadminSecurityThreatsSchema';

export interface SuperadminSecurityThreatsReportFormProps {
  isSubmitting: boolean;
  onSubmit: (payload: SecurityThreatCreateDto) => Promise<boolean>;
  onCancel: () => void;
}

export default function SuperadminSecurityThreatsReportForm({
  isSubmitting,
  onSubmit,
  onCancel,
}: SuperadminSecurityThreatsReportFormProps) {
  const [sourceIp, setSourceIp] = useState('');
  const [severity, setSeverity] = useState<SecurityThreatSeverityDto>('HIGH');
  const [description, setDescription] = useState('');
  const [targetEmail, setTargetEmail] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const ok = await onSubmit({
      severity,
      sourceIp: sourceIp.trim(),
      description: description.trim(),
      targetEmail: targetEmail.trim() || undefined,
    });
    if (ok) {
      setSourceIp('');
      setDescription('');
      setTargetEmail('');
      onCancel();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4"
    >
      <h4 className="text-sm font-bold text-text-primary">Report Security Threat Incident</h4>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-text-secondary">Source IP Address</span>
          <input
            id="security-threat-source-ip"
            name="sourceIp"
            type="text"
            required
            value={sourceIp}
            onChange={(e) => setSourceIp(e.target.value)}
            placeholder="203.0.113.42"
            className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus"
          />
        </label>
        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-text-secondary">Severity</span>
          <select
            id="security-threat-severity"
            name="severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as SecurityThreatSeverityDto)}
            className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus"
          >
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>
        </label>
        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-text-secondary">Target Email (optional)</span>
          <input
            id="security-threat-target-email"
            name="targetEmail"
            type="text"
            value={targetEmail}
            onChange={(e) => setTargetEmail(e.target.value)}
            placeholder="admin@libraryos.org"
            className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus"
          />
        </label>
      </div>
      <label className="block space-y-1 text-xs">
        <span className="font-semibold text-text-secondary">Incident Description</span>
        <input
          id="security-threat-description"
          name="description"
          type="text"
          required
          minLength={3}
          maxLength={500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Credential stuffing burst or brute-force attempt summary"
          className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus"
        />
      </label>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer motion-safe:transition-all motion-safe:active:scale-[0.98]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-50 cursor-pointer motion-safe:transition-all motion-safe:active:scale-[0.98]"
        >
          {isSubmitting ? 'Saving...' : 'Record Threat'}
        </button>
      </div>
    </form>
  );
}

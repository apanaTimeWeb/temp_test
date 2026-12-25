'use client';
// Responsibility: Debounced read-only member match preview (masked phone & shift) inside locker allocation modal.

import { fetchAdminLockerMemberPreview } from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix_api';
import type { AdminLockersMemberPreviewItem } from '@/app/frontend_admin/admin_lockers/lockers_matrix/schemas/AdminLockersMatrixApiSchema';
import { displayValue } from '@/lib/display_value';
import { CheckCircle2, Phone, Clock, User } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AdminLockersMatrixMemberPreviewProps {
  branchId?: string;
  query: string;
  selectedMember: AdminLockersMemberPreviewItem | null;
  onSelectMember: (member: AdminLockersMemberPreviewItem | null) => void;
}

export function AdminLockersMatrixMemberPreview({
  branchId,
  query,
  selectedMember,
  onSelectMember,
}: AdminLockersMatrixMemberPreviewProps) {
  const [matches, setMatches] = useState<AdminLockersMemberPreviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setMatches([]);
      setIsLoading(false);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      setIsLoading(true);
      void fetchAdminLockerMemberPreview(branchId, trimmed)
        .then((items) => {
          if (!active) return;
          setMatches(items);
          const lower = trimmed.toLowerCase();
          const exact = items.find(
            (m) => (m.smartId && m.smartId.toLowerCase() === lower) || m.name.toLowerCase() === lower,
          );
          if (exact) onSelectMember(exact);
          else if (items.length === 1 && items[0]) onSelectMember(items[0]);
        })
        .catch(() => {
          if (active) setMatches([]);
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [branchId, query, onSelectMember]);

  if (query.trim().length < 2 && !selectedMember) return null;

  return (
    <div className="rounded-xl border border-border bg-surface-highlight p-3 space-y-2 text-xs" aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold uppercase tracking-wider text-text-secondary">
          Matched Member Preview (Read-Only)
        </span>
        {isLoading && <span className="text-text-secondary">Searching...</span>}
      </div>

      {!isLoading && matches.length > 1 && !selectedMember && (
        <div className="flex flex-wrap gap-1.5">
          {matches.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMember(m)}
              className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-text-primary hover:border-border-focus hover:bg-surface-hover cursor-pointer"
            >
              {m.name}{m.smartId ? ` · ${m.smartId}` : ''}
            </button>
          ))}
        </div>
      )}

      {selectedMember ? (
        <div className="rounded-lg border border-success bg-success-bg p-2.5 space-y-1.5 text-success-text" data-testid="admin-locker-member-preview">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <CheckCircle2 size={13} aria-hidden="true" />
              {selectedMember.name}
            </span>
            <button
              type="button"
              onClick={() => onSelectMember(null)}
              className="text-xs underline opacity-80 hover:opacity-100 cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-text-primary">
            <div className="inline-flex items-center gap-1">
              <User size={12} className="text-text-secondary shrink-0" aria-hidden="true" />
              <span className="font-mono">{displayValue(selectedMember.smartId)}</span>
            </div>
            <div className="inline-flex items-center gap-1">
              <Phone size={12} className="text-text-secondary shrink-0" aria-hidden="true" />
              <span className="font-mono">{displayValue(selectedMember.phoneMasked)}</span>
            </div>
            <div className="inline-flex items-center gap-1">
              <Clock size={12} className="text-text-secondary shrink-0" aria-hidden="true" />
              <span>{displayValue(selectedMember.shiftName)}</span>
            </div>
          </div>
        </div>
      ) : !isLoading && matches.length === 0 ? (
        <p className="text-text-secondary">
          No active member matched yet — phone &amp; shift will auto-sync from Member Profile once linked.
        </p>
      ) : null}
    </div>
  );
}

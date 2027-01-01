'use client';
// RESPONSIBILITY: Accessible searchable member combobox backed by module-owned GET .../members endpoint.

import { fetchAdminSecurityDepositMemberOptions } from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.api';
import { ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.query_keys';
import type { AdminFinanceSecurityDepositMemberOption } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

interface AdminFinanceSecurityDepositsMemberComboboxProps {
  readonly id: string;
  readonly branchId: string;
  readonly value: string;
  readonly selectedLabel: string;
  readonly disabled?: boolean;
  readonly onSelect: (option: AdminFinanceSecurityDepositMemberOption | null) => void;
  readonly labels: {
    readonly placeholder: string;
    readonly searchPlaceholder: string;
    readonly loading: string;
    readonly noMatch: string;
    readonly loadError: string;
    readonly clear: string;
  };
}

export function AdminFinanceSecurityDepositsMemberCombobox({
  id,
  branchId,
  value,
  selectedLabel,
  disabled,
  onSelect,
  labels,
}: AdminFinanceSecurityDepositsMemberComboboxProps) {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const membersQuery = useQuery({
    queryKey: ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.memberOptions(branchId, debouncedQuery),
    queryFn: ({ signal }) =>
      fetchAdminSecurityDepositMemberOptions({ branchId, search: debouncedQuery || undefined, limit: 25 }, signal),
    enabled: open && Boolean(branchId),
    staleTime: 30_000,
  });

  const options = membersQuery.data ?? [];

  useEffect(() => {
    setActiveIndex(0);
  }, [options.length, debouncedQuery]);

  const choose = (opt: AdminFinanceSecurityDepositMemberOption) => {
    onSelect(opt);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActiveIndex((prev) => (options.length === 0 ? 0 : (prev + 1) % options.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (options.length === 0 ? 0 : (prev - 1 + options.length) % options.length));
    } else if (e.key === 'Enter' && open && options[activeIndex]) {
      e.preventDefault();
      choose(options[activeIndex]);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <button
          id={id}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-expanded={open}
          aria-controls={listboxId}
          aria-haspopup="listbox"
          data-testid="admin_finance_security_deposits-member-combobox"
          onClick={() => setOpen((prev) => !prev)}
          className="admin-input min-h-11 w-full flex items-center justify-between gap-2 text-start pe-2 cursor-pointer disabled:opacity-50"
        >
          <span className={value ? 'truncate text-text-primary' : 'truncate text-text-secondary'}>
            {value ? selectedLabel : labels.placeholder}
          </span>
          <ChevronDown size={14} className="shrink-0 text-text-secondary" aria-hidden="true" />
        </button>
        {value && !disabled ? (
          <button
            type="button"
            aria-label={labels.clear}
            onClick={(e) => { e.stopPropagation(); onSelect(null); }}
            className="absolute end-8 inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={13} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="absolute start-0 end-0 top-full z-40 mt-1 rounded-xl border border-border bg-overlay shadow-dialog overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border bg-card px-2.5 py-2">
            <Search size={13} className="shrink-0 text-text-secondary" aria-hidden="true" />
            <input id="adm-finance-security-deposits-member-combo-query" name="adm-finance-security-deposits-member-combo-query"
              type="text"
              autoFocus
              maxLength={100}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={labels.searchPlaceholder}
              aria-label={labels.searchPlaceholder}
              aria-controls={listboxId}
              className="w-full bg-transparent text-xs text-text-primary placeholder:text-text-secondary focus:outline-none"
            />
          </div>
          <ul id={listboxId} role="listbox" className="max-h-52 overflow-y-auto py-1">
            {membersQuery.isPending ? (
              <li className="flex items-center gap-2 px-3 py-3 text-xs text-text-secondary">
                <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" />
                <span>{labels.loading}</span>
              </li>
            ) : membersQuery.isError ? (
              <li className="px-3 py-3 text-xs text-danger-text">{labels.loadError}</li>
            ) : options.length === 0 ? (
              <li className="px-3 py-3 text-xs text-text-secondary">{labels.noMatch}</li>
            ) : (
              options.map((opt, idx) => {
                const isSelected = opt.id === value;
                const isActive = idx === activeIndex;
                return (
                  <li key={opt.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => choose(opt)}
                      className={`w-full min-h-11 px-3 py-2 text-start text-xs flex items-center justify-between gap-2 cursor-pointer ${isActive ? 'bg-surface-hover' : 'bg-transparent'} hover:bg-surface-hover`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-text-primary">{opt.name}</span>
                        <span className="block truncate font-mono text-text-secondary">{opt.memberCode || opt.status || '—'}</span>
                      </span>
                      {isSelected ? <Check size={14} className="shrink-0 text-primary-text" aria-hidden="true" /> : null}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

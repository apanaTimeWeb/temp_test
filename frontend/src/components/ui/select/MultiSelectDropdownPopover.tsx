'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import type { MultiSelectOption } from '@/components/ui/select/MultiSelectDropdown';

export interface MultiSelectDropdownPopoverProps {
  popoverRef: React.RefObject<HTMLDivElement>;
  anchorRef?: React.RefObject<HTMLElement>;
  listboxRef: React.RefObject<HTMLUListElement>;
  portalClassName?: string;
  positionStyle: React.CSSProperties;
  options: MultiSelectOption[];
  selectedSet: Set<string>;
  selectedCount: number;
  allSelected: boolean;
  showSelectAll: boolean;
  selectAllLabel: string;
  clearLabel: string;
  emptyMessage: string;
  ariaLabel: string;
  onToggle: (value: string) => void;
  onSelectAll: () => void;
  onClear: () => void;
  onEscape: () => void;
}

const PORTAL_THEME_CLASSES = ['admin-theme', 'superadmin-theme', 'mgr-theme'] as const;
const PORTAL_THEME_SELECTOR = '.admin-theme, .superadmin-theme, .mgr-theme';

export function MultiSelectDropdownPopover({
  popoverRef,
  anchorRef,
  listboxRef,
  portalClassName,
  positionStyle,
  options,
  selectedSet,
  selectedCount,
  allSelected,
  showSelectAll,
  selectAllLabel,
  clearLabel,
  emptyMessage,
  ariaLabel,
  onToggle,
  onSelectAll,
  onClear,
  onEscape,
}: MultiSelectDropdownPopoverProps) {
  if (typeof document === 'undefined') {
    return null;
  }

  const matchedThemeEl =
    portalClassName === undefined ? anchorRef?.current?.closest(PORTAL_THEME_SELECTOR) : null;
  const resolvedPortalClassName =
    portalClassName !== undefined
      ? portalClassName.trim() || undefined
      : PORTAL_THEME_CLASSES.find((cls) => matchedThemeEl?.classList.contains(cls));

  const popoverNode = (
    <div
      ref={popoverRef}
      role="presentation"
      className="fixed z-40 rounded-xl border border-border bg-card shadow-dialog overflow-hidden flex flex-col"
      style={positionStyle}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          e.nativeEvent.stopImmediatePropagation();
          onEscape();
        }
      }}
    >
      {(showSelectAll || selectedCount > 0) && options.length > 0 ? (
        <div className="px-2.5 py-2 border-b border-border bg-surface flex items-center justify-between gap-2 shrink-0">
          {showSelectAll ? (
            <button
              type="button"
              onClick={onSelectAll}
              className="text-xs font-semibold text-primary-text hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1"
            >
              {allSelected ? clearLabel : selectAllLabel}
            </button>
          ) : (
            <span className="text-xs text-text-secondary" />
          )}
          {selectedCount > 0 ? (
            <button
              type="button"
              onClick={onClear}
              className="text-xs font-semibold text-danger-text hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1"
            >
              {clearLabel} ({selectedCount})
            </button>
          ) : null}
        </div>
      ) : null}

      <ul
        ref={listboxRef}
        role="listbox"
        aria-multiselectable="true"
        aria-label={ariaLabel}
        className="overflow-y-auto p-1.5 space-y-0.5 text-xs"
      >
        {options.length === 0 ? (
          <li role="status" className="py-4 px-3 text-center text-text-secondary text-xs">
            {emptyMessage}
          </li>
        ) : (
          options.map((opt) => {
            const isSelected = selectedSet.has(opt.value.toLowerCase());
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                aria-disabled={opt.disabled}
                tabIndex={opt.disabled ? -1 : 0}
                onClick={() => !opt.disabled && onToggle(opt.value)}
                onKeyDown={(e) => {
                  if (opt.disabled) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggle(opt.value);
                  }
                }}
                className={`min-h-11 flex items-center gap-2.5 px-2.5 py-2 rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  opt.disabled
                    ? 'opacity-40 cursor-not-allowed text-text-disabled'
                    : isSelected
                      ? 'bg-primary-subtle text-primary-text font-semibold cursor-pointer'
                      : 'text-text-primary hover:bg-surface-hover cursor-pointer'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-primary border-primary text-on-primary'
                      : 'border-border bg-card'
                  }`}
                >
                  {isSelected ? <Check size={12} strokeWidth={3} /> : null}
                </span>
                <span className="flex flex-col min-w-0">
                  <span className="truncate">{opt.label}</span>
                  {opt.subLabel ? (
                    <span className="text-xs text-text-secondary font-normal truncate">{opt.subLabel}</span>
                  ) : null}
                </span>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );

  return createPortal(
    resolvedPortalClassName ? (
      <div className={`contents ${resolvedPortalClassName}`}>{popoverNode}</div>
    ) : (
      popoverNode
    ),
    document.body,
  );
}

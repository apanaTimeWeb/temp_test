'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { Check, Search, X } from 'lucide-react';
import type { ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

export interface SearchableComboboxPopoverProps {
  popoverRef: React.RefObject<HTMLDivElement>;
  anchorRef?: React.RefObject<HTMLElement>;
  portalClassName?: string;
  positionStyle: React.CSSProperties;
  searchInputRef: React.RefObject<HTMLInputElement>;
  listboxRef: React.RefObject<HTMLUListElement>;
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder: string;
  filteredOptions: ComboboxOption[];
  countLabel: string;
  singularCountLabel?: string;
  clearSearchLabel?: string;
  emptyMessage?: string;
  value?: string;
  highlightedIndex: number;
  onHighlight: (index: number) => void;
  onSelect: (value: string) => void;
  ariaLabel: string;
}

const PORTAL_THEME_CLASSES = ['admin-theme', 'superadmin-theme', 'mgr-theme'] as const;
const PORTAL_THEME_SELECTOR = '.admin-theme, .superadmin-theme, .mgr-theme';

export function SearchableComboboxPopover({
  popoverRef,
  anchorRef,
  portalClassName,
  positionStyle,
  searchInputRef,
  listboxRef,
  search,
  onSearchChange,
  searchPlaceholder,
  filteredOptions,
  countLabel,
  singularCountLabel,
  clearSearchLabel = 'Clear search',
  emptyMessage = 'No matching results found',
  value,
  highlightedIndex,
  onHighlight,
  onSelect,
  ariaLabel,
}: SearchableComboboxPopoverProps) {
  if (typeof document === 'undefined') {
    return null;
  }

  // Inherit role theme tokens inside the body portal without applying box layout rules (e.g. min-h-screen) to the popover.
  const matchedThemeEl =
    portalClassName === undefined ? anchorRef?.current?.closest(PORTAL_THEME_SELECTOR) : null;
  const resolvedPortalClassName =
    portalClassName !== undefined
      ? portalClassName.trim() || undefined
      : PORTAL_THEME_CLASSES.find((cls) => matchedThemeEl?.classList.contains(cls));

  const resolvedCountLabel =
    filteredOptions.length === 1 ? (singularCountLabel ?? countLabel) : countLabel;

  const popoverNode = (
    <div
      ref={popoverRef}
      role="presentation"
      className="fixed z-40 rounded-xl border border-border bg-card shadow-dialog overflow-hidden"
      style={positionStyle}
    >
      <div className="p-2 border-b border-border bg-card flex items-center gap-2">
        <div className="relative flex items-center flex-1 min-w-0">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-secondary pointer-events-none" />
          <input
            id="searchable-combobox-search"
            name="comboboxSearch"
            aria-label={searchPlaceholder || 'Search options'}
            maxLength={100}
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full bg-input border border-border rounded-lg pl-8 pr-7 py-1.5 text-xs text-text-primary placeholder:text-secondary focus:outline-none focus-visible:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-secondary hover:text-primary p-0.5 rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title={clearSearchLabel}
              aria-label={clearSearchLabel}
            >
              <X size={13} />
            </button>
          )}
        </div>
        <span className="text-[10px] text-secondary whitespace-nowrap bg-surface-highlight px-2 py-1 rounded-md border border-border font-medium shrink-0">
          {filteredOptions.length} {resolvedCountLabel}
        </span>
      </div>

      <ul
        ref={listboxRef}
        role="listbox"
        tabIndex={-1}
        aria-label={ariaLabel}
        className="max-h-60 overflow-y-auto p-1 space-y-0.5 divide-y-0 text-xs"
      >
        {filteredOptions.length === 0 ? (
          <li role="status" className="py-6 px-3 text-center text-secondary text-xs">
            {emptyMessage}
          </li>
        ) : (
          filteredOptions.map((opt, index) => {
            const isSelected = opt.value === value;
            const isHighlighted = index === highlightedIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                aria-disabled={opt.disabled}
                onClick={() => !opt.disabled && onSelect(opt.value)}
                onMouseEnter={() => onHighlight(index)}
                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
                  opt.disabled
                    ? 'opacity-40 cursor-not-allowed text-disabled'
                    : isSelected
                    ? 'bg-primary-subtle text-primary-text font-medium'
                    : isHighlighted
                    ? 'bg-surface-hover text-text-primary'
                    : 'text-text-primary hover:bg-surface-hover'
                }`}
              >
                <div className="flex flex-col min-w-0 pr-1">
                  <span className="truncate font-medium">{opt.label}</span>
                  {opt.subLabel && <span className="text-[11px] text-secondary truncate">{opt.subLabel}</span>}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {opt.badge && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-surface-highlight text-secondary">
                      {opt.badge}
                    </span>
                  )}
                  {isSelected && <Check size={14} className="text-primary-text font-bold" />}
                </div>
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
    document.body
  );
}

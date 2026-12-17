'use client';

import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useId } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { SearchableComboboxPopover } from '@/components/ui/combobox/SearchableComboboxPopover';

export interface ComboboxOption {
  value: string;
  label: string;
  subLabel?: string;
  badge?: string;
  disabled?: boolean;
}

export interface SearchableComboboxProps {
  options: ComboboxOption[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  id?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  'data-testid'?: string;
  countLabel?: string;
  /** Controlled search value for server-side search. When provided, internal search state is ignored. */
  search?: string;
  /** Callback fired when search input changes. Use for server-side search with debouncing. */
  onSearchChange?: (search: string) => void;
}

export function SearchableCombobox({
  options,
  value,
  onChange,
  placeholder = 'Select option...',
  searchPlaceholder = 'Type to search...',
  disabled = false,
  clearable = true,
  className = '',
  id,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  'data-testid': dataTestId,
  countLabel = 'options',
  search: controlledSearch,
  onSearchChange,
}: SearchableComboboxProps) {
  const generatedId = useId();
  const comboboxId = id || generatedId;
  const [isOpen, setIsOpen] = useState(false);
  const [internalSearch, setInternalSearch] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({});

  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);

  const isControlled = controlledSearch !== undefined;
  const search = isControlled ? controlledSearch : internalSearch;
  const setSearch = useCallback(
    (val: string) => {
      if (isControlled) {
        onSearchChange?.(val);
      } else {
        setInternalSearch(val);
      }
    },
    [isControlled, onSearchChange],
  );

  const selectedOption = options.find((opt) => opt.value === value);

  const filteredOptions = options.filter((opt) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      opt.label.toLowerCase().includes(q) ||
      (opt.subLabel && opt.subLabel.toLowerCase().includes(q)) ||
      opt.value.toLowerCase().includes(q)
    );
  });

  // Position floating portal relative to trigger and flip upward when near viewport bottom
  const updatePopoverPosition = useCallback(() => {
    const triggerEl = containerRef.current;
    if (!triggerEl || typeof window === 'undefined') return;
    const rect = triggerEl.getBoundingClientRect();
    const viewportPadding = 8;
    const estimatedHeight = 290;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openAbove = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    const maxAllowedWidth = Math.max(200, window.innerWidth - viewportPadding * 2);
    const width = rect.width > 0 ? Math.min(rect.width, maxAllowedWidth) : undefined;
    const clampedLeft =
      rect.width > 0
        ? Math.max(viewportPadding, Math.min(rect.left, window.innerWidth - (width ?? 240) - viewportPadding))
        : viewportPadding;

    if (openAbove) {
      setPopoverStyle({
        bottom: Math.max(viewportPadding, window.innerHeight - rect.top + 6),
        left: clampedLeft,
        width,
        minWidth: rect.width > 0 ? undefined : 220,
      });
    } else {
      setPopoverStyle({
        top: Math.max(viewportPadding, rect.bottom + 6),
        left: clampedLeft,
        width,
        minWidth: rect.width > 0 ? undefined : 220,
      });
    }
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePopoverPosition();
    window.addEventListener('scroll', updatePopoverPosition, true);
    window.addEventListener('resize', updatePopoverPosition);
    return () => {
      window.removeEventListener('scroll', updatePopoverPosition, true);
      window.removeEventListener('resize', updatePopoverPosition);
    };
  }, [isOpen, updatePopoverPosition]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      const insideContainer = containerRef.current?.contains(target);
      const insidePopover = popoverRef.current?.contains(target);
      if (!insideContainer && !insidePopover) {
        setIsOpen(false);
        setSearch('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, setSearch]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setHighlightedIndex(0);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setHighlightedIndex(-1);
    }
  }, [isOpen]);

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
    setSearch('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearch('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setSearch('');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredOptions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredOptions.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        const target = filteredOptions[highlightedIndex];
        if (!target.disabled) {
          handleSelect(target.value);
        }
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className}`}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger Button */}
      <button
        type="button"
        id={comboboxId}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || placeholder}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        data-testid={dataTestId}
        className={`w-full min-h-10 px-3 py-2 rounded-xl border bg-card text-left flex items-center justify-between gap-2 text-xs transition-colors focus:outline-none focus:ring-2 ${
          ariaInvalid
            ? 'border-danger ring-2 ring-danger/30 focus:ring-danger'
            : 'border-border focus:ring-primary'
        } ${
          disabled
            ? 'opacity-50 cursor-not-allowed bg-muted text-disabled'
            : `${ariaInvalid ? '' : 'hover:border-border-strong '}cursor-pointer text-text-primary`
        }`}
      >
        <span className="truncate flex-1">
          {selectedOption ? (
            <span className="flex items-center gap-2">
              <span className="font-medium text-text-primary">{selectedOption.label}</span>
              {selectedOption.subLabel && (
                <span className="text-secondary text-[11px] truncate">
                  ({selectedOption.subLabel})
                </span>
              )}
              {selectedOption.badge && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary-subtle text-primary-text shrink-0">
                  {selectedOption.badge}
                </span>
              )}
            </span>
          ) : (
            <span className="text-secondary font-normal">{placeholder}</span>
          )}
        </span>

        <span className="flex items-center gap-1 shrink-0 text-secondary">
          {clearable && selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onChange('');
                }
              }}
              title="Clear selection"
              className="p-0.5 rounded hover:bg-surface-hover text-secondary hover:text-primary transition-colors cursor-pointer"
            >
              <X size={13} />
            </span>
          )}
          <ChevronDown
            size={14}
            className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <SearchableComboboxPopover
          popoverRef={popoverRef}
          positionStyle={popoverStyle}
          searchInputRef={searchInputRef}
          listboxRef={listboxRef}
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setHighlightedIndex(0);
          }}
          searchPlaceholder={searchPlaceholder}
          filteredOptions={filteredOptions}
          countLabel={countLabel}
          value={value}
          highlightedIndex={highlightedIndex}
          onHighlight={setHighlightedIndex}
          onSelect={handleSelect}
          ariaLabel={ariaLabel || placeholder}
        />
      )}
    </div>
  );
}


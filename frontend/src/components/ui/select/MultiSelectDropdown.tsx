'use client';

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { MultiSelectDropdownPopover } from '@/components/ui/select/MultiSelectDropdownPopover';

export interface MultiSelectOption {
  value: string;
  label: string;
  subLabel?: string;
  disabled?: boolean;
}

export interface MultiSelectDropdownProps {
  options: MultiSelectOption[];
  values: string[];
  onChange: (nextValues: string[]) => void;
  placeholder?: string;
  selectedCountLabel?: (count: number) => string;
  selectAllLabel?: string;
  clearLabel?: string;
  emptyMessage?: string;
  disabled?: boolean;
  showSelectAll?: boolean;
  className?: string;
  portalClassName?: string;
  id?: string;
  name?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  'data-testid'?: string;
}

/** Splits delimited multi-value strings into unique individual non-empty items while preserving order. */
export function splitIndividualFilterTokens(rawValues: readonly (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of rawValues) {
    if (!raw) continue;
    for (const piece of raw.split(/[+,]/)) {
      const clean = piece.replace(/\s*\([^)]*\)\s*$/, '').trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

export function MultiSelectDropdown({
  options,
  values,
  onChange,
  placeholder = 'All options',
  selectedCountLabel = (count) => `${count} selected`,
  selectAllLabel = 'Select all',
  clearLabel = 'Clear',
  emptyMessage = 'No options available',
  disabled = false,
  showSelectAll = true,
  className = '',
  portalClassName,
  id,
  name,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  'data-testid': dataTestId,
}: MultiSelectDropdownProps) {
  const generatedId = useId();
  const triggerId = id || generatedId;
  const [isOpen, setIsOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({});

  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);

  const selectedSet = new Set(values.map((v) => v.toLowerCase()));
  const selectedOptions = options.filter((opt) => selectedSet.has(opt.value.toLowerCase()));
  const enabledOptions = options.filter((opt) => !opt.disabled);

  const updatePopoverPosition = useCallback(() => {
    const triggerEl = containerRef.current;
    if (!triggerEl || typeof window === 'undefined') return;
    const rect = triggerEl.getBoundingClientRect();
    const pad = 8;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openAbove = spaceBelow < 280 && rect.top > spaceBelow;
    const width = Math.min(Math.max(rect.width, 220), Math.max(220, window.innerWidth - pad * 2));
    const left = Math.max(pad, Math.min(rect.left, window.innerWidth - width - pad));
    setPopoverStyle(
      openAbove
        ? {
            bottom: Math.max(pad, window.innerHeight - rect.top + 6),
            left,
            width,
            maxHeight: Math.max(160, rect.top - pad * 2),
          }
        : {
            top: Math.max(pad, rect.bottom + 6),
            left,
            width,
            maxHeight: Math.max(160, window.innerHeight - rect.bottom - pad * 2),
          },
    );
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

  useEffect(() => {
    if (!isOpen) return;
    function handleOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  const handleToggle = (optValue: string) => {
    const key = optValue.toLowerCase();
    if (selectedSet.has(key)) {
      onChange(values.filter((v) => v.toLowerCase() !== key));
    } else {
      onChange([...values, optValue]);
    }
  };

  const handleSelectAll = () => {
    const allSelected =
      enabledOptions.length > 0 &&
      enabledOptions.every((opt) => selectedSet.has(opt.value.toLowerCase()));
    onChange(allSelected ? [] : enabledOptions.map((opt) => opt.value));
  };

  const handleClear = (e?: React.MouseEvent | React.KeyboardEvent) => {
    e?.stopPropagation();
    onChange([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation();
      setIsOpen(false);
    } else if (!isOpen && (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ')) {
      e.preventDefault();
      setIsOpen(true);
    }
  };

  const triggerText =
    selectedOptions.length === 0
      ? placeholder
      : selectedOptions.length === 1
        ? selectedOptions[0].label
        : selectedCountLabel(values.length);

  return (
    <div ref={containerRef} className={`relative ${className}`} onKeyDown={handleKeyDown}>
      {name ? <input type="hidden" name={name} value={values.join(', ')} /> : null}
      {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props */}
      <button
        type="button"
        id={triggerId}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || placeholder}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        data-testid={dataTestId}
        className={`w-full min-h-11 px-3 py-2 rounded-xl border bg-input text-left flex items-center justify-between gap-2 text-xs font-medium motion-safe:transition-colors focus:outline-none focus-visible:ring-2 ${
          ariaInvalid
            ? 'border-danger focus-visible:ring-danger'
            : isOpen
              ? 'border-primary focus-visible:ring-focus-ring'
              : 'border-border focus-visible:ring-focus-ring'
        } ${
          disabled
            ? 'opacity-50 cursor-not-allowed text-text-disabled'
            : 'hover:border-primary cursor-pointer text-text-primary'
        }`}
      >
        <span className={`truncate ${selectedOptions.length === 0 ? 'text-text-secondary' : 'text-text-primary font-semibold'}`}>
          {triggerText}
        </span>

        <span className="flex items-center gap-1 shrink-0 text-text-secondary">
          {values.length > 0 && !disabled ? (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleClear(e);
                }
              }}
              aria-label={clearLabel}
              title={clearLabel}
              className="p-0.5 rounded hover:bg-surface-hover hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <X size={13} aria-hidden="true" />
            </span>
          ) : null}
          <ChevronDown
            size={14}
            aria-hidden="true"
            className={`motion-safe:transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {isOpen ? (
        <MultiSelectDropdownPopover
          popoverRef={popoverRef}
          anchorRef={containerRef}
          listboxRef={listboxRef}
          portalClassName={portalClassName}
          positionStyle={popoverStyle}
          options={options}
          selectedSet={selectedSet}
          selectedCount={values.length}
          allSelected={
            enabledOptions.length > 0 &&
            enabledOptions.every((opt) => selectedSet.has(opt.value.toLowerCase()))
          }
          showSelectAll={showSelectAll}
          selectAllLabel={selectAllLabel}
          clearLabel={clearLabel}
          emptyMessage={emptyMessage}
          ariaLabel={ariaLabel || placeholder}
          onToggle={handleToggle}
          onSelectAll={handleSelectAll}
          onClear={() => onChange([])}
          onEscape={() => setIsOpen(false)}
        />
      ) : null}
    </div>
  );
}

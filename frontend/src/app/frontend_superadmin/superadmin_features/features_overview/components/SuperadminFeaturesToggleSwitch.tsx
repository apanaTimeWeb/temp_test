'use client';
// RESPONSIBILITY: Reusable iOS-style animated ON/OFF toggle switch component.
// Features vibrant green background with bold "ON" text and solid white circular knob when active.

import React from 'react';

interface SuperadminFeaturesToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  labelOn?: string;
  labelOff?: string;
  title?: string;
  ariaLabel?: string;
  className?: string;
}

export function SuperadminFeaturesToggleSwitch({
  checked,
  onChange,
  disabled = false,
  size = 'md',
  labelOn = 'ON',
  labelOff = 'OFF',
  title,
  ariaLabel,
  className = '',
}: SuperadminFeaturesToggleSwitchProps) {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    onChange(!checked);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      onChange(!checked);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || title}
      title={title}
      disabled={disabled}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={`relative inline-flex items-center shrink-0 rounded-full select-none cursor-pointer motion-safe:transition-colors motion-safe:duration-200 focus:outline-hidden focus:ring-2 focus:ring-focus-ring sa-toggle-switch--${size} ${
        checked ? 'sa-toggle-switch--checked' : ''
      } ${
        disabled
          ? checked
            ? 'opacity-75 cursor-not-allowed bg-success border border-border'
            : 'opacity-65 cursor-not-allowed bg-surface border border-border'
          : checked
          ? 'bg-success border border-border shadow-card motion-safe:active:scale-95'
          : 'bg-surface-hover border border-border shadow-inner motion-safe:active:scale-95'
      } ${className}`}
    >
      {/* Background Labels */}
      {checked ? (
        <span
          className={`sa-toggle-switch-label-on--${size} absolute font-black tracking-wider text-on-primary select-none pointer-events-none uppercase leading-none`}
        >
          {labelOn}
        </span>
      ) : (
        <span
          className={`sa-toggle-switch-label-off--${size} absolute font-black tracking-wider text-text-secondary select-none pointer-events-none uppercase leading-none`}
        >
          {labelOff}
        </span>
      )}

      {/* Solid Circular Knob */}
      <span
        aria-hidden="true"
        className={`sa-toggle-switch-knob sa-toggle-switch-knob--${size} pointer-events-none inline-block rounded-full bg-card shadow-card shrink-0`}
      />
    </button>
  );
}

export default SuperadminFeaturesToggleSwitch;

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
      className={`relative inline-flex items-center shrink-0 rounded-full select-none cursor-pointer motion-safe:transition-colors motion-safe:duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-[#0a0d24] sa-toggle-switch--${size} ${
        checked ? 'sa-toggle-switch--checked' : ''
      } ${
        disabled
          ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700'
          : checked
          ? 'bg-white dark:bg-[#16a34a] hover:bg-slate-100 dark:hover:bg-[#15803d] border border-emerald-400/40 shadow-md shadow-emerald-500/25 active:scale-95'
          : 'bg-slate-700 hover:bg-slate-600 border border-slate-600/80 shadow-inner active:scale-95'
      } ${className}`}
    >
      {/* Background Labels */}
      {checked ? (
        <span
          className={`sa-toggle-switch-label-on--${size} absolute font-black tracking-wider text-slate-900 dark:text-white select-none pointer-events-none uppercase leading-none drop-shadow-xs`}
        >
          {labelOn}
        </span>
      ) : (
        <span
          className={`sa-toggle-switch-label-off--${size} absolute font-black tracking-wider text-slate-800 dark:text-slate-200 select-none pointer-events-none uppercase leading-none`}
        >
          {labelOff}
        </span>
      )}

      {/* Solid Pure White Circular Knob */}
      <span
        aria-hidden="true"
        className={`sa-toggle-switch-knob sa-toggle-switch-knob--${size} pointer-events-none inline-block rounded-full bg-white shadow-md shadow-black/40 shrink-0`}
      />
    </button>
  );
}

export default SuperadminFeaturesToggleSwitch;

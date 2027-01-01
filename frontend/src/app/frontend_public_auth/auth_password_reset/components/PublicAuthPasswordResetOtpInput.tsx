// RESPONSIBILITY: Owns the six-digit OTP slot interaction (paste, arrow keys, backspace, sync).
'use client';

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { PUBLIC_AUTH_OTP_SLOT_IDS } from '@/app/frontend_public_auth/auth_password_reset/constants/public_auth_password_reset.constants';
import type { PublicAuthPasswordResetOtpInputProps } from '@/app/frontend_public_auth/auth_password_reset/types/public_auth_password_reset.types';

/**
 * Six-digit accessible OTP entry group keeping visible slots synchronized with parent RHF state.
 * Supports paste distribution, ArrowLeft/ArrowRight navigation, and Backspace focus retreat.
 */
export default function PublicAuthPasswordResetOtpInput({
  value,
  disabled,
  invalid,
  errorId,
  label,
  digitLabel,
  requiredLabel,
  onChange,
}: PublicAuthPasswordResetOtpInputProps) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  // Data-flow rationale: keep six visible slots synchronized when parent form value resets or updates externally.
  useEffect(() => {
    const normalized = value.padEnd(6, ' ').slice(0, 6).split('').map((digit) => digit.trim());
    if (normalized.join('') !== digits.join('')) setDigits(normalized);
  }, [value, digits]);

  const update = (nextDigits: string[]) => {
    setDigits(nextDigits);
    onChange(nextDigits.join(''));
  };

  const handleDigitChange = (index: number, inputValue: string) => {
    const digit = inputValue.replace(/\D/g, '').slice(-1);
    const nextDigits = [...digits];
    nextDigits[index] = digit;
    update(nextDigits);
    if (digit && index < nextDigits.length - 1) refs.current[index + 1]?.focus();
  };

  const handleDigitKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) refs.current[index - 1]?.focus();
    if (event.key === 'ArrowLeft' && index > 0) refs.current[index - 1]?.focus();
    if (event.key === 'ArrowRight' && index < digits.length - 1) refs.current[index + 1]?.focus();
  };

  const handleOtpPaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const pastedOtp = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedOtp.length > 0) {
      update(pastedOtp.padEnd(6, ' ').slice(0, 6).split('').map((digit) => digit.trim()));
      refs.current[Math.min(pastedOtp.length - 1, 5)]?.focus();
    }
    event.preventDefault();
  };

  return (
    <>
      <p id="auth-reset-otp-label" className="text-sm font-medium text-text-secondary">
        {label}
        <span aria-hidden="true" className="ms-1 text-danger-text">*</span>
        <span className="sr-only">{requiredLabel}</span>
      </p>
      <div
        className="flex justify-center gap-1 sm:gap-3"
        role="group"
        aria-labelledby="auth-reset-otp-label"
        onPaste={handleOtpPaste}
        data-testid="auth-reset-otp-group"
      >
        {digits.map((digit, index) => (
          <input
            key={PUBLIC_AUTH_OTP_SLOT_IDS[index]}
            ref={(element) => {
              refs.current[index] = element;
            }}
            id={`auth-reset-otp-${index + 1}`}
            name={`otpDigit${index + 1}`}
            data-testid={`auth-reset-otp-digit-${index + 1}-input`}
            required
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            value={digit}
            onChange={(event) => handleDigitChange(index, event.target.value)}
            onKeyDown={(event) => handleDigitKeyDown(index, event)}
            aria-label={`${digitLabel} ${index + 1}`}
            aria-invalid={invalid}
            aria-describedby={errorId}
            className={`h-11 w-11 shrink-0 rounded-lg border bg-input text-center text-lg font-bold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${invalid ? 'border-danger' : 'border-border-input'} disabled:cursor-not-allowed disabled:bg-surface-highlight disabled:text-text-disabled`}
            disabled={disabled}
          />
        ))}
      </div>
    </>
  );
}

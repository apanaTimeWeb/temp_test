'use client';

import { useEffect } from 'react';
import {
  focusFirstInvalidFieldInForm,
  isFocusableInvalidControl,
  scrollControlIntoViewCenter,
} from '@/lib/formValidationFocus';

/**
 * Global form UX observer that watches form submissions and native invalid events,
 * then smoothly scrolls to and focuses the topmost invalid or missing field.
 */
export function FormInvalidFocusObserver() {
  useEffect(() => {
    const pendingFormTimers = new WeakMap<HTMLFormElement, number>();
    let invalidRafId: number | null = null;
    let firstInvalidTarget: HTMLElement | null = null;

    const handleInvalid = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element) || !isFocusableInvalidControl(target)) return;

      if (!firstInvalidTarget) {
        firstInvalidTarget = target;
      }

      if (invalidRafId === null) {
        invalidRafId = window.requestAnimationFrame(() => {
          invalidRafId = null;
          const candidate = firstInvalidTarget;
          firstInvalidTarget = null;
          if (candidate && candidate.isConnected) {
            scrollControlIntoViewCenter(candidate);
          }
        });
      }
    };

    const handleSubmit = (event: Event) => {
      const rawTarget = event.target;
      const target =
        rawTarget instanceof HTMLFormElement
          ? rawTarget
          : rawTarget instanceof Element
            ? rawTarget.closest('form')
            : null;
      if (!target) return;

      const existingTimer = pendingFormTimers.get(target);
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer);
      }

      // Wait briefly so sync state updates and async resolvers (e.g. Zod) finish committing errors.
      const timerId = window.setTimeout(() => {
        pendingFormTimers.delete(target);
        if (!target.isConnected) return;
        focusFirstInvalidFieldInForm(target);
      }, 45);

      pendingFormTimers.set(target, timerId);
    };

    document.addEventListener('invalid', handleInvalid, true);
    document.addEventListener('submit', handleSubmit, true);

    return () => {
      document.removeEventListener('invalid', handleInvalid, true);
      document.removeEventListener('submit', handleSubmit, true);
      if (invalidRafId !== null) {
        window.cancelAnimationFrame(invalidRafId);
      }
    };
  }, []);

  return null;
}

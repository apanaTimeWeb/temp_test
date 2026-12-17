/**
 * Pure DOM utilities for scrolling to and focusing the first missing or invalid
 * field inside any submitted HTMLFormElement (native controls, custom widgets
 * such as SearchableCombobox, or hidden-input-backed option groups).
 */

const INTERACTIVE_PRIMARY_SELECTOR = [
  'input:not([type="hidden"]):not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[aria-haspopup="listbox"]:not([disabled])',
  '[role="combobox"]:not([disabled])',
].join(', ');

const INTERACTIVE_FALLBACK_SELECTOR = [
  'button:not([disabled]):not([type="submit"])',
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
].join(', ');

const INVALID_INDICATOR_SELECTOR = [
  '[aria-invalid="true"]',
  '[role="alert"]',
  '.mgr-input-error',
  '.mgr-error',
  '.admin-error',
  '.sa-error',
  'input:invalid',
  'select:invalid',
  'textarea:invalid',
].join(', ');

const FIELD_CONTAINER_SELECTOR = [
  '.mgr-form-field',
  '.admin-form-field',
  '[data-field-group]',
  '[data-field]',
  '.space-y-1',
  '.space-y-1\\.5',
  '.space-y-2',
  '.form-group',
].join(', ');

function escapeCssIdentifier(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/([^\w-])/g, '\\$1');
}

function isHiddenInDom(element: Element): boolean {
  if (!(element instanceof HTMLElement)) return true;
  if (element.hidden) return true;
  if (element.closest('[hidden], [aria-hidden="true"]')) return true;
  const style = element.style;
  if (style?.display === 'none' || style?.visibility === 'hidden') return true;
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    const computed = window.getComputedStyle(element);
    if (computed.display === 'none' || computed.visibility === 'hidden') {
      return true;
    }
  }
  return false;
}

export function isFocusableInvalidControl(element: Element | null): element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false;
  if (isHiddenInDom(element)) return false;
  if ((element as HTMLButtonElement | HTMLInputElement).disabled) return false;
  if (element instanceof HTMLInputElement && element.type === 'hidden') return false;
  if (element instanceof HTMLButtonElement && element.type === 'submit') return false;

  const tag = element.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON') {
    return true;
  }
  if (element.getAttribute('role') === 'combobox') return true;
  const tabIndexAttr = element.getAttribute('tabindex');
  return tabIndexAttr !== null && tabIndexAttr !== '-1';
}

function findControlLinkedByIdOrDescribedBy(form: HTMLFormElement, errorElement: Element): HTMLElement | null {
  const errorId = errorElement.id?.trim();
  if (!errorId) return null;

  const describedTarget = form.querySelector(`[aria-describedby~="${escapeCssIdentifier(errorId)}"]`);
  if (isFocusableInvalidControl(describedTarget)) {
    return describedTarget;
  }

  if (errorId.endsWith('-error')) {
    const baseId = errorId.slice(0, -6);
    if (baseId) {
      const idTarget = form.querySelector(`#${escapeCssIdentifier(baseId)}`);
      if (isFocusableInvalidControl(idTarget)) {
        return idTarget;
      }
    }
  }

  return null;
}

function findControlInFieldContainer(form: HTMLFormElement, indicator: Element): HTMLElement | null {
  let container: Element | null = indicator.closest(FIELD_CONTAINER_SELECTOR);
  if (!container || container === form || !form.contains(container)) {
    container = indicator.parentElement;
  }
  if (!container || container === form || !form.contains(container)) {
    return null;
  }

  // Prefer actual form inputs / comboboxes before generic buttons (e.g. preset/generate helpers).
  const primaryMatches = container.querySelectorAll(INTERACTIVE_PRIMARY_SELECTOR);
  for (const candidate of primaryMatches) {
    if (isFocusableInvalidControl(candidate)) {
      return candidate;
    }
  }

  const fallbackMatches = container.querySelectorAll(INTERACTIVE_FALLBACK_SELECTOR);
  for (const candidate of fallbackMatches) {
    if (isFocusableInvalidControl(candidate)) {
      return candidate;
    }
  }

  return null;
}

export function findFirstInvalidControlInForm(form: HTMLFormElement): {
  control: HTMLElement | null;
  fallbackAlert: HTMLElement | null;
} {
  const indicators = form.querySelectorAll(INVALID_INDICATOR_SELECTOR);
  let fallbackAlert: HTMLElement | null = null;

  for (const indicator of indicators) {
    if (isHiddenInDom(indicator)) continue;

    // Ignore empty persistent alert regions that have no visible validation text.
    if (indicator.getAttribute('role') === 'alert' && !indicator.textContent?.trim()) {
      continue;
    }

    if (isFocusableInvalidControl(indicator)) {
      return { control: indicator, fallbackAlert };
    }

    const linkedControl = findControlLinkedByIdOrDescribedBy(form, indicator);
    if (linkedControl) {
      return { control: linkedControl, fallbackAlert };
    }

    const containerControl = findControlInFieldContainer(form, indicator);
    if (containerControl) {
      return { control: containerControl, fallbackAlert };
    }

    if (!fallbackAlert && indicator instanceof HTMLElement) {
      fallbackAlert = indicator;
    }
  }

  return { control: null, fallbackAlert };
}

export function scrollControlIntoViewCenter(element: HTMLElement): void {
  if (typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  }
}

export function scrollAndFocusElement(element: HTMLElement | null): void {
  if (!element || !element.isConnected) return;
  scrollControlIntoViewCenter(element);
  if (document.activeElement !== element && typeof element.focus === 'function') {
    element.focus({ preventScroll: true });
  }
}

export function focusFirstInvalidFieldInForm(form: HTMLFormElement | null): HTMLElement | null {
  if (!form || !form.isConnected) return null;

  const { control, fallbackAlert } = findFirstInvalidControlInForm(form);
  if (control) {
    scrollAndFocusElement(control);
    return control;
  }

  if (fallbackAlert) {
    scrollControlIntoViewCenter(fallbackAlert);
  }

  return null;
}

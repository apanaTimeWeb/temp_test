// RESPONSIBILITY: Leaf-local accessible modal focus-trap and focus-restore helper (WCAG 2.2 AA).
// FLOW: DetailModal / ExportModal -> attachModalFocusTrap(container, onClose, blockEscape) -> cleanup

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function attachModalFocusTrap(
  container: HTMLElement | null,
  onClose: () => void,
  blockEscape = false,
): () => void {
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (container) {
    const focusables = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    if (focusables.length > 0 && !container.contains(document.activeElement)) {
      focusables[0].focus();
    }
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      if (!blockEscape) {
        event.preventDefault();
        onClose();
      }
      return;
    }
    if (event.key !== 'Tab' || !container) return;
    const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (event.shiftKey) {
      if (!active || active === first || !container.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (!active || active === last || !container.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  return () => {
    window.removeEventListener('keydown', handleKeyDown);
    if (previousFocus?.isConnected) {
      previousFocus.focus();
    }
  };
}

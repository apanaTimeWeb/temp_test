export function printThermal(payload: Record<string, unknown>): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('library-os:thermal-print', { detail: { fieldCount: Object.keys(payload).length } }));
  }
}

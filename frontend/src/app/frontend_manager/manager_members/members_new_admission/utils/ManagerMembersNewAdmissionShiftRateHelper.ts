/** Resolves optional per-shift rate override from plan.shiftRatesMinor, falling back to base priceMinor. */
export function resolveClientPlanShiftMinor(
  basePriceMinor: number,
  shiftRatesMinor: Record<string, number> | null | undefined,
  shiftName?: string,
): number {
  if (!shiftRatesMinor || typeof shiftRatesMinor !== 'object' || !shiftName?.trim()) return basePriceMinor;
  const raw = shiftName.trim().toLowerCase();
  const compact = raw.replace(/[^a-z0-9]/g, '');
  const candidates = [
    raw, compact,
    compact.includes('full') ? 'fullday' : '',
    compact.includes('morning') ? 'morning' : '',
    compact.includes('afternoon') ? 'afternoon' : '',
    compact.includes('evening') ? 'evening' : '',
    compact.includes('night') ? 'night' : '',
  ].filter(Boolean);
  for (const [k, v] of Object.entries(shiftRatesMinor)) {
    const keyNorm = k.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (candidates.includes(k.toLowerCase()) || candidates.includes(keyNorm)) {
      if (Number.isFinite(v) && v >= 0) return v;
    }
  }
  return basePriceMinor;
}

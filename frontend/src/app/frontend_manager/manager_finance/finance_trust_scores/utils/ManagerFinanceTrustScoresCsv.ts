/** Safely serializes untrusted CSV values for spreadsheet consumers. */
export function sanitizeManagerTrustScoresCsvCell(value: unknown): string {
  const text = String(value ?? '');
  // A leading apostrophe prevents spreadsheet formula evaluation, including when
  // a formula marker is preceded by whitespace, control characters (TAB/CR/LF), or a BOM.
  const safe = /^[\t\r\n\u0000-\u0020\uFEFF]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

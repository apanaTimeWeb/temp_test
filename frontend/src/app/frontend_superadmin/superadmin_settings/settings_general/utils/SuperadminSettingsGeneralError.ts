// RESPONSIBILITY: Preserve closed API error metadata (statusCode + errorCode) for settings_general without exposing raw server messages.
export class SettingsGeneralRequestError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;

  constructor(fallbackMessage: string, statusCode?: number, errorCode?: string) {
    super(fallbackMessage);
    this.name = 'SettingsGeneralRequestError';
    this.statusCode = typeof statusCode === 'number' ? statusCode : 0;
    this.errorCode = typeof errorCode === 'string' && /^[A-Z0-9._-]{1,80}$/.test(errorCode) ? errorCode : '';
  }
}

export function formatSettingsGeneralErrorTag(err: unknown): string {
  if (!(err instanceof SettingsGeneralRequestError)) return '';
  const parts = [err.statusCode ? `HTTP ${err.statusCode}` : '', err.errorCode].filter(Boolean);
  return parts.length > 0 ? ` (${parts.join(' / ')})` : '';
}

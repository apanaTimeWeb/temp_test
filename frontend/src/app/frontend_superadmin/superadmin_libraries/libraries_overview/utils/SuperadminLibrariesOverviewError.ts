// RESPONSIBILITY: Preserve closed API error metadata (statusCode + errorCode) for libraries_overview without exposing raw server messages.
// FLOW: useSuperadminLibrariesOverview -> LibrariesOverviewRequestError -> SuperadminLibrariesCreateAccountModal / PageClient.

export class LibrariesOverviewRequestError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;

  constructor(fallbackMessage: string, statusCode?: number, errorCode?: string) {
    super(fallbackMessage);
    this.name = 'LibrariesOverviewRequestError';
    this.statusCode = typeof statusCode === 'number' ? statusCode : 0;
    this.errorCode = typeof errorCode === 'string' && /^[A-Z0-9._-]{1,80}$/.test(errorCode) ? errorCode : '';
  }
}

export function formatLibrariesOverviewError(err: unknown, fallback: string): string {
  if (!(err instanceof LibrariesOverviewRequestError)) return fallback;
  const tag = [err.statusCode ? `HTTP ${err.statusCode}` : '', err.errorCode].filter(Boolean).join(' / ');
  if (err.statusCode === 409) {
    return `Library conflict — record already exists or was updated elsewhere.${tag ? ` (${tag})` : ''}`;
  }
  if (err.statusCode === 403) {
    return `You do not have permission for this library action.${tag ? ` (${tag})` : ''}`;
  }
  if (err.statusCode === 400) {
    return `Please check your entered details and try again.${tag ? ` (${tag})` : ''}`;
  }
  return tag ? `${fallback} (${tag})` : fallback;
}

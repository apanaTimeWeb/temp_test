// RESPONSIBILITY: Host core contract ambient stubs for standalone portability of navigation-shell (budget 6/7).

export interface NavigationShellHostTenantContext {
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly actorId?: string;
  readonly roles?: readonly string[];
}

export interface NavigationShellHostApiSuccess<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly requestId: string;
  readonly statusCode?: number;
}

export interface NavigationShellHostQueryExecutor {
  query(sql: string, params?: readonly unknown[]): Promise<unknown>;
}

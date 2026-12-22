// RESPONSIBILITY: Ambient contract stubs for standalone compilation verification of analytics-usage-reports (Rule 0A.2, Gate 10).
// FLOW: Test/standalone harness only -> never imported by production runtime code

export interface CoreDataSourceStub {
  readonly isInitialized: boolean;
  query(sql: string, params?: readonly unknown[]): Promise<unknown>;
  transaction(
    isolationLevel: string,
    work: (manager: { query(sql: string, params?: readonly unknown[]): Promise<unknown> }) => Promise<unknown>,
  ): Promise<unknown>;
}

export type RequiredCoreContractName =
  | 'SuperadminJwtAuthGuard'
  | 'SuperadminRolesGuard'
  | 'SuperadminIdempotencyInterceptor'
  | 'SuperadminCurrentUserDecorator'
  | 'SuperadminValidationPipe'
  | 'SuperadminResponseInterceptor'
  | 'DataSource';

// RESPONSIBILITY: Ambient contract stubs for standalone compilation verification of analytics-security-reports (Rule 0A.2, Gate 10).
// FLOW: Test/standalone harness only -> never imported by production runtime code

export interface CoreActorClaimStub {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

export interface CoreApiResponseEnvelopeStub<TData> {
  readonly success: boolean;
  readonly message: string;
  readonly requestId: string;
  readonly data: TData;
}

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

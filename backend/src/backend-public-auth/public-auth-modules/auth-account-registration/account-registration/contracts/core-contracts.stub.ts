// RESPONSIBILITY: Ambient host core contract stubs matching host src/core/* 1:1 for standalone compilation (Rule 0A.2, Gate 10, Rule 90 Gate 7).
// FLOW: Standalone compiler / test harness -> contracts/core-contracts.stub.ts

/** Mirrors `@/core/types/api-response.types.ts` (Rule 28). */
export type StubApiResponse<T> = StubApiSuccess<T> | StubApiFailure;

export interface StubApiSuccess<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly requestId: string;
  readonly statusCode?: number;
}

export interface StubValidationErrorItem {
  readonly field: string;
  readonly message: string;
}

export interface StubApiFailure {
  readonly success: false;
  readonly message: string;
  readonly data: null;
  readonly error: string;
  readonly errorCode: string;
  readonly statusCode: number;
  readonly requestId: string;
  readonly validationErrors?: readonly StubValidationErrorItem[];
}

/** Mirrors `@/core/entities/base-master.entity.ts` (Rule 58). */
export interface StubBaseMasterEntity {
  readonly id: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly deletedAt: Date | null;
}

/** Minimal MASTER_DB DataSource contract consumed by PublicAuthAccountRegistrationService. */
export interface StubMasterDataSource {
  readonly isInitialized: boolean;
  transaction<T>(work: (manager: { query(sql: string, parameters?: unknown[]): Promise<unknown> }) => Promise<T>): Promise<T>;
}

/** Minimal structured logger contract mirroring NestJS / PinoLogger (Rule 14). */
export interface StubPinoLogger {
  log(message: string): void;
  warn(message: string): void;
  error(message: string, trace?: string): void;
}

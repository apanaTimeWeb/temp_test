// RESPONSIBILITY: Public-auth module artifact for core-contracts.stub.ts.
// FLOW: public-auth boundary -> core-contracts.stub.ts

// Ambient host core contracts for standalone compilation & offline testing (Rule 0A.2, Gate 10).
export interface StubApiSuccess<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly requestId: string;
  readonly statusCode?: number;
}

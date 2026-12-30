// RESPONSIBILITY: Pure framework-free domain models for manager-navigation/navigation-shell (Rule 89).
// FLOW: Repositories -> Mapper -> Service -> Controllers

/** Pure domain representation of a single manager header notification. */
export interface ManagerNavigationNotificationDomainModel {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly createdAt: string;
  readonly category: string;
  readonly priority: string;
  readonly isRead: boolean;
  readonly branchName: string;
}

/** Pure domain representation of the authenticated manager header profile. */
export interface ManagerNavigationProfileDomainModel {
  readonly userName: string;
  readonly userEmail: string;
  readonly libraryName: string;
  readonly branchLabel: string;
  readonly tenantId: string;
  readonly branchId: string | null;
  readonly userId: string;
  readonly photoUrl: string | null;
}

/** Raw SQL row shape returned from notification queries. */
export interface ManagerNavigationNotificationSqlRow {
  readonly id?: unknown;
  readonly title?: unknown;
  readonly message?: unknown;
  readonly category?: unknown;
  readonly priority?: unknown;
  readonly is_read?: unknown;
  readonly created_at?: unknown;
  readonly branch_name?: unknown;
}

/** Raw SQL row shape returned from header profile query. */
export interface ManagerNavigationProfileSqlRow {
  readonly display_name: string | null;
  readonly email: string | null;
  readonly library_name: string | null;
  readonly branch_label: string | null;
  readonly has_photo?: boolean | null;
}

/** Request shape carried by Express/NestJS manager navigation handlers. */
export interface ManagerNavigationRequestContext {
  readonly tenantContext?: {
    readonly libraryId?: string;
    readonly branchId?: string;
    readonly actorId?: string;
    readonly roles?: readonly string[];
  };
  readonly user?: {
    readonly actorId?: string;
    readonly sub?: string;
    readonly branchId?: string;
  };
  readonly requestId?: string;
}

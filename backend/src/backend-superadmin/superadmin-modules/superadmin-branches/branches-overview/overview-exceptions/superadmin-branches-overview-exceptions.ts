// RESPONSIBILITY: Typed domain exceptions for branches-overview (Rule 6 & Rule 64).
// FLOW: SuperadminBranchesOverviewAuthorizationService | SuperadminBranchesOverviewBranchCloseService | SuperadminBranchesOverviewBranchCreateService | SuperadminBranchesOverviewBranchDirectoryQueryService | +1 more -> SuperadminBranchesOverviewException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';

export class SuperadminBranchesOverviewException extends HttpException {
  readonly errorCode: string;

  constructor(errorCode: string, message: string, status: HttpStatus) {
    super({ errorCode, message, statusCode: status }, status);
    this.errorCode = errorCode;
  }
}

export class BranchNotFoundException extends SuperadminBranchesOverviewException {
  constructor(branchId: string) {
    super(
      SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.NOT_FOUND,
      `Branch ${branchId} was not found.`,
      HttpStatus.NOT_FOUND,
    );
  }
}

export class BranchCloseSafetyException extends SuperadminBranchesOverviewException {
  constructor(branchId: string, outstandingBooks: number, memberDuesMinor: string) {
    super(
      SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.CLOSE_SAFETY_FAILED,
      `Branch ${branchId} cannot be closed until outstandingBooks (${outstandingBooks}) and memberDuesMinor (${memberDuesMinor}) are zero.`,
      HttpStatus.CONFLICT,
    );
  }
}

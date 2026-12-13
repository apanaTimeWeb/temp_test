// RESPONSIBILITY: Typed HTTP exceptions for api-rate-limits-policy so failures never silently fall back to in-memory Maps.
// FLOW: Service / Repository -> SuperadminApiRateLimitsPolicy*Exception -> NestJS global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_API_RATE_LIMITS_POLICY_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-constants/superadmin-api-rate-limits-policy-constants.js';

/**
 * Thrown when the caller lacks required superadmin API rate-limit permissions.
 */
export class SuperadminApiRateLimitsPolicyForbiddenException extends HttpException {
  constructor(message = 'Missing required permission for API rate-limit policies') {
    super({ errorCode: SUPERADMIN_API_RATE_LIMITS_POLICY_ERRORS.FORBIDDEN, message }, HttpStatus.FORBIDDEN);
  }
}

/**
 * Thrown when rate-limit policy payload or query parameters fail validation.
 */
export class SuperadminApiRateLimitsPolicyValidationException extends HttpException {
  constructor(message = 'Invalid API rate-limit policy parameters') {
    super({ errorCode: SUPERADMIN_API_RATE_LIMITS_POLICY_ERRORS.VALIDATION, message }, HttpStatus.BAD_REQUEST);
  }
}

/**
 * Thrown when PostgreSQL persistence is unavailable or fails.
 */
export class SuperadminApiRateLimitsPolicyInternalException extends HttpException {
  constructor(message = 'Failed to persist or query API rate-limit policies in PostgreSQL') {
    super({ errorCode: SUPERADMIN_API_RATE_LIMITS_POLICY_ERRORS.INTERNAL, message }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

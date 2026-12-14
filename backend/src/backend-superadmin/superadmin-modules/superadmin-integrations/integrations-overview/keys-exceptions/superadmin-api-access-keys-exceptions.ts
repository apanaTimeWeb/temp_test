// RESPONSIBILITY: Typed HTTP exceptions for api-access-keys so failures are never masked by in-memory fallbacks.
// FLOW: Service / ReadRepository -> SuperadminApiAccessKeys*Exception -> NestJS global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_API_ACCESS_KEYS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-constants/superadmin-api-access-keys-constants.js';

/**
 * Thrown when the caller lacks required superadmin API access key permissions.
 */
export class SuperadminApiAccessKeysForbiddenException extends HttpException {
  constructor(message = 'Missing required permission for API access keys') {
    super({ errorCode: SUPERADMIN_API_ACCESS_KEYS_ERRORS.FORBIDDEN, message }, HttpStatus.FORBIDDEN);
  }
}

/**
 * Thrown when API key request parameters or payload fail validation.
 */
export class SuperadminApiAccessKeysValidationException extends HttpException {
  constructor(message = 'Invalid API access key request parameters') {
    super({ errorCode: SUPERADMIN_API_ACCESS_KEYS_ERRORS.VALIDATION, message }, HttpStatus.BAD_REQUEST);
  }
}

/**
 * Thrown when the requested API access key does not exist.
 */
export class SuperadminApiAccessKeysNotFoundException extends HttpException {
  constructor(keyId: string) {
    super(
      { errorCode: SUPERADMIN_API_ACCESS_KEYS_ERRORS.NOT_FOUND, message: `${SUPERADMIN_API_ACCESS_KEYS_ERRORS.NOT_FOUND}:${keyId}` },
      HttpStatus.NOT_FOUND,
    );
  }
}

/**
 * Thrown when an operation conflicts with the API key's current lifecycle state (e.g., rotating a revoked key).
 */
export class SuperadminApiAccessKeysConflictException extends HttpException {
  constructor(message = 'API access key state conflict') {
    super({ errorCode: SUPERADMIN_API_ACCESS_KEYS_ERRORS.CONFLICT, message }, HttpStatus.CONFLICT);
  }
}

/**
 * Thrown when PostgreSQL persistence is unavailable or fails.
 */
export class SuperadminApiAccessKeysInternalException extends HttpException {
  constructor(message = 'Failed to persist or query API access keys in PostgreSQL') {
    super({ errorCode: SUPERADMIN_API_ACCESS_KEYS_ERRORS.INTERNAL, message }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

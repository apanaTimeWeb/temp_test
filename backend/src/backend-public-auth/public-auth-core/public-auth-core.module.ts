// RESPONSIBILITY: Role-level NestJS core infrastructure module for public_auth (zero business logic).
// FLOW: BackendPublicAuthModule -> PublicAuthCoreModule

import { Module } from '@nestjs/common';

/**
 * Role-level framework infrastructure container for public authentication.
 * Contains zero domain services, DTOs, or repositories per Backend Rule 2.
 */
@Module({})
export class PublicAuthCoreModule {}

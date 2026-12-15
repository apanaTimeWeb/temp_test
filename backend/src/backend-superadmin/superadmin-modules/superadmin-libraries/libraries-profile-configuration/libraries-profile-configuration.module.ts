// RESPONSIBILITY: Autonomous NestJS sub-module definition for libraries-profile-configuration.
// FLOW: superadmin domain aggregator module -> LibrariesProfileConfigurationModule -> controllers/providers

import { BadRequestException, Module, NotFoundException } from '@nestjs/common';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import { DataSource } from 'typeorm';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import { SuperadminLibrariesProfileConfigurationCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-controllers/superadmin-libraries-profile-configuration-command.controller.js';
import { SuperadminLibrariesProfileConfigurationQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-controllers/superadmin-libraries-profile-configuration-query.controller.js';
import { SuperadminLibrariesProfileConfigurationAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-authorization.service.js';
import {
  SuperadminLibrariesProfileConfigurationLibraryProfileQueryService,
  type LibraryProfileReadPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-query.service.js';
import {
  SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService,
  type LibraryProfileWritePort,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-update.service.js';

import type { LibraryProfileConfigurationDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminLibrariesProfileConfigurationCommandController,
    SuperadminLibrariesProfileConfigurationQueryController,
  ],
  providers: [
    SuperadminLibrariesProfileConfigurationAuthorizationService,
    {
      provide: SuperadminLibrariesProfileConfigurationLibraryProfileQueryService,
      inject: [SuperadminLibrariesProfileConfigurationAuthorizationService, DataSource],
      useFactory: (auth: SuperadminLibrariesProfileConfigurationAuthorizationService, dataSource: DataSource) => {
        const reader: LibraryProfileReadPort = {
          async findByActorId(actorId: string): Promise<LibraryProfileConfigurationDomainRecord | null> {
            const rows = (await dataSource.query(
              `SELECT id::text, display_name, email, phone, revision FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
              [actorId],
            )) as { id: string; display_name: string; email: string; phone: string | null; revision: number }[];
            if (rows.length === 0) return null;
            return {
              id: rows[0].id,
              fullName: rows[0].display_name,
              email: rows[0].email,
              phone: rows[0].phone ?? '',
              revision: rows[0].revision,
            };
          },
        };
        return new SuperadminLibrariesProfileConfigurationLibraryProfileQueryService(auth, reader);
      },
    },
    {
      provide: SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService,
      inject: [SuperadminLibrariesProfileConfigurationAuthorizationService, DataSource],
      useFactory: (auth: SuperadminLibrariesProfileConfigurationAuthorizationService, dataSource: DataSource) => {
        const writer: LibraryProfileWritePort = {
          async updateProfile(actorId: string, _idempotencyKey: string, payload: unknown): Promise<LibraryProfileConfigurationDomainRecord> {
            const p = payload as { fullName: string; email: string; phone: string };
            const rows = extractReturningRows<{ id: string; display_name: string; email: string; phone: string | null; revision: number }>(await dataSource.query(
              `UPDATE public.users SET display_name = $2, email = $3, phone = $4, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
               WHERE id = $1::uuid AND deleted_at IS NULL
               RETURNING id::text, display_name, email, phone, revision`,
              [actorId, p.fullName, p.email, p.phone],
            ));
            if (rows.length === 0) {
              throw new NotFoundException('LIBRARIES.PROFILE.NOT_FOUND');
            }
            return {
              id: rows[0].id,
              fullName: rows[0].display_name,
              email: rows[0].email,
              phone: rows[0].phone ?? p.phone,
              revision: rows[0].revision,
            };
          },
          async changePassword(actorId: string, _idempotencyKey: string, currentPassword: string, newPassword: string): Promise<void> {
            const existing = (await dataSource.query(
              `SELECT password_hash FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
              [actorId],
            )) as Array<{ password_hash: string | null }>;
            if (existing.length === 0) {
              throw new NotFoundException('LIBRARIES.PROFILE.NOT_FOUND');
            }
            const storedHash = existing[0].password_hash;
            if (storedHash) {
              const [salt, expectedHex] = storedHash.split(':');
              if (!salt || !expectedHex) {
                throw new BadRequestException('Current master password verification failed.');
              }
              const actual = scryptSync(currentPassword, salt, 64);
              const expected = Buffer.from(expectedHex, 'hex');
              if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
                throw new BadRequestException('Current master password is incorrect.');
              }
            }
            const nextSalt = randomBytes(16).toString('hex');
            const nextDerived = scryptSync(newPassword, nextSalt, 64).toString('hex');
            await dataSource.query(
              `UPDATE public.users SET password_hash = $2, is_temporary_password = false, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
               WHERE id = $1::uuid AND deleted_at IS NULL`,
              [actorId, `${nextSalt}:${nextDerived}`],
            );
          },
        };
        return new SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService(auth, writer);
      },
    },
  ],
  exports: [SuperadminLibrariesProfileConfigurationAuthorizationService],
})
export class LibrariesProfileConfigurationModule {}

// RESPONSIBILITY: Forward-only master migration scrubbing secret-bearing idempotency response payloads (AD-U28-B05).
// FLOW: master-runtime-migrations.registry.ts -> CoreIdempotencyRedactSensitivePayloads1796600000111 -> public.idempotency_keys

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdempotencyRedactSensitivePayloads1796600000111 implements MigrationInterface {
    public readonly name = 'CoreIdempotencyRedactSensitivePayloads1796600000111';

    public async up(queryRunner: QueryRunner): Promise<void> {
        if (!queryRunner.isTransactionActive) {
            throw new Error('CoreIdempotencyRedactSensitivePayloads1796600000111.up requires an active transaction');
        }
        const table = (await queryRunner.query(
            `SELECT to_regclass('public.idempotency_keys') IS NOT NULL AS present`,
        )) as Array<{ present: boolean }>;
        if (!table[0]?.present) return;

        await queryRunner.query(
            `UPDATE public.idempotency_keys
          SET response_payload = NULL,
              updated_at = NOW()
        WHERE response_payload IS NOT NULL
          AND response_payload::text ~* '(temporaryPassword|tempPassword|passwordHash|"password"|"token"|accessToken|refreshToken|"secret"|"otp")'`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        if (!queryRunner.isTransactionActive) {
            throw new Error('CoreIdempotencyRedactSensitivePayloads1796600000111.down requires an active transaction');
        }
        const table = (await queryRunner.query(
            `SELECT to_regclass('public.idempotency_keys') IS NOT NULL AS present`,
        )) as Array<{ present: boolean }>;
        if (!table[0]?.present) return;
        // Irreversible data scrub: no-op by design (Rule: forward-only migrations).
    }
}

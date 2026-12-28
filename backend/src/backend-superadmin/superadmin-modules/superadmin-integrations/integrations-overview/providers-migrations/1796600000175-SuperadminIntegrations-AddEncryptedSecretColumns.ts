// RESPONSIBILITY: Forward additive migration adding AES-256-GCM encrypted secret columns for integration providers and webhook endpoints (INF-05).
// FLOW: TypeORM migration runner -> up() adds encrypted_credentials & secret_encrypted nullable text columns

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminIntegrationsAddEncryptedSecretColumns1796600000175 implements MigrationInterface {
  name = 'SuperadminIntegrationsAddEncryptedSecretColumns1796600000175';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_integrations_providers_records
        ADD COLUMN IF NOT EXISTS encrypted_credentials text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhooks_endpoints_records
        ADD COLUMN IF NOT EXISTS secret_encrypted text NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_webhooks_endpoints_records
        DROP COLUMN IF EXISTS secret_encrypted
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_integrations_providers_records
        DROP COLUMN IF EXISTS encrypted_credentials
    `);
  }
}

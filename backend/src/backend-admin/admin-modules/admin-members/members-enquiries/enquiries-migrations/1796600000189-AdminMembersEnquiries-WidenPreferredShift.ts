// RESPONSIBILITY: Forward-only migration widening public.admin_enquiries.preferred_shift from varchar(64) to varchar(255) for multi-shift enquiries.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersEnquiriesWidenPreferredShift1796600000189 implements MigrationInterface {
  name = 'AdminMembersEnquiriesWidenPreferredShift1796600000189';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_enquiries
        ALTER COLUMN preferred_shift TYPE character varying(255)
    `);
  }

  public async down(): Promise<void> {
    // Irreversible forward-only widening migration (preserve multi-shift enquiry selections).
  }
}

// RESPONSIBILITY: TENANT_DB entity for issued member Smart ID cards & QR credentials (Rule 39A).
// FLOW: ManagerMembersIdCardGeneratorRepository -> ManagerMembersIdCardGeneratorCardEntity -> PostgreSQL (manager_member_id_cards).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../../../backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';

export enum ManagerIdCardStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  REVOKED = 'REVOKED',
}

/**
 * TENANT_DB schema for member digital/printed Smart ID cards.
 */
@Entity('manager_member_id_cards')
@Unique('UQ_mgr_id_card_gym_num', ['gymId', 'cardNumber'])
@Index('IDX_mgr_id_card_member', ['gymId', 'memberId'])
@Check('CHK_mgr_id_card_print_nonneg', 'print_count >= 0')
export class ManagerMembersIdCardGeneratorCardEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_id_card_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'member_id', type: 'uuid', comment: 'Cardholder member FK (admin_members.id).' })
  declare memberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_id_card_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'card_number', type: 'varchar', length: 40, comment: 'Unique printed Smart ID card code (e.g., LIB-001).' })
  declare cardNumber: string;

  @Column({ name: 'qr_payload', type: 'varchar', length: 255, comment: 'Signed or structured QR payload used by QR attendance scanner.' })
  declare qrPayload: string;

  @Column({ name: 'template_code', type: 'varchar', length: 40, default: 'STANDARD', comment: 'Card visual template identifier.' })
  declare templateCode: string;

  @Column({ name: 'issued_date', type: 'date', comment: 'YYYY-MM-DD card issue date (Rule 71).' })
  declare issuedDate: string;

  @Column({ name: 'expiry_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD card expiry date (Rule 71).' })
  declare expiryDate: string | null;

  @Column({ name: 'print_count', type: 'integer', default: 1, comment: 'Number of times card was printed/exported.' })
  declare printCount: number;

  @Column({ name: 'status', type: 'enum', enum: ManagerIdCardStatus, default: ManagerIdCardStatus.ACTIVE, comment: 'Card validity status.' })
  declare status: ManagerIdCardStatus;
}

import { MANAGER_MEMBERS_DIRECTORY_ROUTES } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';
import {
  MANAGER_MEMBERS_LEAVE_REASONS,
} from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryFreezeModal';
import { MANAGER_MEMBERS_STATUS_BADGES } from '@/app/frontend_manager/manager_members/members_directory/constants/ManagerMembersDirectoryConstants';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const readSource = (relativePath: string) =>
  readFileSync(join(__dirname, '..', relativePath), 'utf8');

describe('Manager Members Directory - Freeze / Leave & Collect Fee Enhancements', () => {
  it('defines comprehensive leave/freeze reasons covering exams, home visits, and medical leave', () => {
    const reasons = MANAGER_MEMBERS_LEAVE_REASONS.map((r) => r.label);
    expect(reasons).toContain('Home Visit / Family Function');
    expect(reasons).toContain('Outstation Competitive Exam');
    expect(reasons).toContain('Medical Leave / Illness');
    expect(reasons).toContain('Semester College Exams');
    expect(reasons).toContain('Personal Travel / Break');
    expect(reasons).toContain('Other Reason');
  });

  it('provides accessible modal structure in ManagerMembersDirectoryFreezeModal', () => {
    const modalSource = readSource(
      'components/manager_members_directory_sections/ManagerMembersDirectoryFreezeModal.tsx'
    );
    expect(modalSource).toContain('role="dialog"');
    expect(modalSource).toContain('aria-labelledby="freeze-modal-title"');
    expect(modalSource).toContain('Apply Leave / Freeze Membership');
    expect(modalSource).toContain('Auto-Extend Plan Expiry');
    expect(modalSource).toContain('Confirm & Pause Membership');
    expect(modalSource).toContain('createPortal(modalContent, document.body)');
  });

  it('exposes centralized Collect Fee route and Freeze/Resume actions in Member Profile Section', () => {
    const profileSource = readSource(
      'components/manager_members_directory_sections/ManagerMembersDirectoryProfileSection.tsx'
    );
    const bannerSource = readSource(
      'components/manager_members_directory_sections/ManagerMembersDirectoryProfileFrozenBanner.tsx'
    );
    expect(MANAGER_MEMBERS_DIRECTORY_ROUTES.collectFee).toBe('/frontend_manager/manager_finance/finance_collect_fee');
    expect(profileSource).toContain('handleCollectFee');
    expect(profileSource).toContain('MANAGER_MEMBERS_DIRECTORY_ROUTES.collectFee');
    expect(profileSource).toContain('action_collect_fee');
    expect(profileSource).toContain('action_freeze_leave');
    expect(profileSource).toContain('action_resume_membership');
    expect(profileSource).toContain('ManagerMembersDirectoryProfileFrozenBanner');
    expect(bannerSource).toContain('Membership Currently Paused / Frozen');
    expect(profileSource).toContain('ManagerMembersDirectoryFreezeModal');
  });

  it('exposes centralized quick Collect Fee action in Directory Table', () => {
    const tableSource = readSource(
      'components/manager_members_directory_sections/ManagerMembersDirectoryTable.tsx'
    );
    expect(tableSource).toContain('handleQuickCollectFee');
    expect(tableSource).toContain('MANAGER_MEMBERS_DIRECTORY_ROUTES.collectFee');
  });

  it('verifies ManagerMembersDirectorySupportingSections does not render placeholder SOPs & mock audit logs', () => {
    const supportingSource = readSource(
      'components/manager_members_directory_sections/ManagerMembersDirectorySupportingSections.tsx'
    );
    expect(supportingSource).not.toContain('Membership Operations & Counter SOP Guidelines');
    expect(supportingSource).not.toContain('Recent Member Lifecycle Activity & Audit Log');
  });

  it('includes On Leave in status badges dictionary', () => {
    expect(MANAGER_MEMBERS_STATUS_BADGES).toHaveProperty('On Leave');
    expect(MANAGER_MEMBERS_STATUS_BADGES['On Leave'].className).toContain('mgr-badge--info');
  });
});

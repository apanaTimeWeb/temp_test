import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe,expect,it } from 'vitest';

const moduleRoot = [
  join(process.cwd(), 'src/app/frontend_manager/manager_members/members_enquiries'),
  join(process.cwd(), 'app/frontend_manager/manager_members/members_enquiries'),
  join(process.cwd(), 'frontend_manager/manager_members/members_enquiries'),
  join(process.cwd(), '..', '..'),
  join(process.cwd(), '..'),
  process.cwd(),
].find((candidate) => existsSync(join(candidate, 'config/manager_members_enquiries.url_config.ts')) && existsSync(join(candidate, 'components/manager_members_enquiries_views/ManagerMembersEnquiriesAddPage.tsx')));
if (!moduleRoot) throw new Error('Could not locate the canonical members_enquiries module from the test working directory.');
const readSource = (relativePath: string) => readFileSync(join(moduleRoot, relativePath), 'utf8');

describe('CRM form contract guard', () => {
  it('routes follow-up submissions through the canonical callback without discarding input', () => {
    const source = readSource('components/manager_members_enquiries_forms/ManagerMembersEnquiriesFollowUpFormPanel.tsx');
    expect(source).not.toMatch(/handleSubmit\(\(\)\s*=>\s*undefined\)/);
    expect(source).toContain('onAddFollowUp');
  });

  it('wires CRM enquiry creation through hook-owned API submission with RHF validation', () => {
    const source = readSource('components/manager_members_enquiries_views/ManagerMembersEnquiriesAddPage.tsx');
    expect(source).toContain('useManagerMembersEnquiriesAdd');
    expect(source).toContain('manager-crm-create-draft-feedback');
    expect(source).toMatch(/type="submit"/);
  });
});

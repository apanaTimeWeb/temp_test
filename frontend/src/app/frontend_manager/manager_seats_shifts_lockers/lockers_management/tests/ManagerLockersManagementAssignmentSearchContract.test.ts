import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const moduleRootCandidates = [
  join(process.cwd(), 'src/app/frontend_manager/manager_seats_shifts_lockers/lockers_management'),
  join(process.cwd(), 'app/frontend_manager/manager_seats_shifts_lockers/lockers_management'),
  join(process.cwd(), 'frontend/src/app/frontend_manager/manager_seats_shifts_lockers/lockers_management'),
];
const moduleRoot = moduleRootCandidates.find((candidate) =>
  existsSync(join(candidate, 'components/manager_lockers_management_views/ManagerLockersManagementClient.tsx')),
);
if (!moduleRoot) throw new Error('Could not locate canonical source for search contract verification.');
const source = readFileSync(
  join(moduleRoot, 'components/manager_lockers_management_views/ManagerLockersManagementClient.tsx'),
  'utf8',
);

describe('live locker assignment search contract', () => {
  it('removes dead hidden rbg4 stub and uses live assignLocker and ErrorBoundary', () => {
    expect(source).not.toContain('rbg4-managerseatsshiftslockerslockersclient-175');
    expect(source).toContain('assignLocker(');
    expect(source).toContain('ManagerLockersManagementErrorBoundary');
  });
});

export interface DeploymentRecord {
  version: string;
  commitSha: string;
  author: string;
  timestamp: string;
  status: 'Live' | 'Superseded' | 'Rolled Back';
  notes: string;
}

export const INITIAL_DEPLOYMENTS: DeploymentRecord[] = [
  {
    version: 'runtime-build',
    commitSha: 'local',
    author: 'Server Runtime',
    timestamp: 'Active Process',
    status: 'Live',
    notes: 'Set APP_VERSION and GIT_COMMIT_SHA on the server to display real CI/CD release provenance.',
  },
];

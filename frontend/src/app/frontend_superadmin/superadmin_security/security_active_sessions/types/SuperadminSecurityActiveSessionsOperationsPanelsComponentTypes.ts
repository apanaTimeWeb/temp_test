// RESPONSIBILITY: Define compile-time types for security active sessions; types alone do not validate runtime payloads.
// FLOW: Feature source -> superadmin_security/security_active_sessions/types/SuperadminSecurityActiveSessionsOperationsPanelsComponentTypes.ts -> shared local type contract -> component/API/hook consumers.
/** Component and local state types owned by security_active_sessions. */

export type SuperadminSecuritySession = {
  id: string | number;
  ip: string;
  device: string;
  time: string;
  location: string;
  user: string;
  role?: string;
  status: 'ACTIVE' | 'REVOKED';
};

export interface SuperadminSecurityOperationsPanelsProps {
  activeTab: string;
  sessions: readonly SuperadminSecuritySession[];
  handleForceLogout: (id: string | number) => void;
  handleRevokeAll: () => void;
  isRevoking?: boolean;
  revokingSessionId?: string | null;
}

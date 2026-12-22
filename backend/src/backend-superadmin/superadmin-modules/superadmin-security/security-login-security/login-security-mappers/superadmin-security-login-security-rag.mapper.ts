// RESPONSIBILITY: Sanitized Markdown projection for `?format=rag` queries in security-login-security (Rule 117).
// FLOW: SuperadminSecurityLoginSecurityQueryController -> mapLoginPolicyToRagMarkdown -> markdown response

import type { SuperadminSecurityLoginPolicyRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-types/superadmin-security-login-security-types.js';

function safeLine(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/[\\`*_{}\[\]()#+.!|<>]/g, '\\$&');
}

/**
 * Renders the login security policy into concise, sanitized Markdown.
 */
export function mapLoginPolicyToRagMarkdown(policy: SuperadminSecurityLoginPolicyRecord): string {
  return [
    '# Login Security Policy',
    `- MaxFailed: ${policy.maxFailed} | LockDuration (mins): ${policy.lockDuration} | SessionTimeout (mins): ${policy.sessionTimeout}`,
    `- ForceLogout: ${policy.forceLogout} | ProgressiveDelay: ${policy.progressiveDelay} | IpAutoQuarantine: ${policy.ipAutoQuarantine}`,
    `- CaptchaTrigger: ${policy.captchaTrigger} | SingleConcurrentSession: ${policy.singleConcurrentSession} | SuspiciousTravelAlert: ${policy.suspiciousTravelAlert}`,
    `- InviteExpiryHours: ${policy.inviteExpiryHours} | ResetTokenExpiryMins: ${policy.resetTokenExpiryMins}`,
    `- UpdatedAt: ${safeLine(policy.updatedAt)}`,
  ].join('\n');
}

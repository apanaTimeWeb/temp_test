export const MANAGER_SETTINGS_SECURITY_SCENARIOS = {
  securitySettings: {
    profile: {
      name: 'Rajesh Kumar',
      role: 'Library Branch Manager',
      email: 'rajesh.kumar@smartlibrary.in',
      phone: '+91 98765 43210',
      branchName: 'Central Library · Main Branch',
      branchCode: 'LIB-MAIN-01',
      accountCreated: '15 Jan 2025',
      lastPasswordChanged: '45 days ago',
    },
    mfaRequired: false,
    twoFactor: {
      enabled: false,
      secretKey: 'JBSWY3DPEHPK3PXP',
      qrPayload: 'otpauth://totp/SmartLibrary:rajesh.kumar@smartlibrary.in?secret=JBSWY3DPEHPK3PXP&issuer=SmartLibrary',
      backupCodesRemaining: 8,
    },
    activeSessions: [
      {
        id: 'session-win-current',
        device: 'Dell OptiPlex 7090',
        browser: 'Chrome 130.0',
        os: 'Windows 11 Pro',
        ip: '103.21.58.12',
        location: 'Patna, Bihar, India',
        lastActive: 'Active now',
        isCurrent: true,
        deviceType: 'desktop',
      },
    ],
    loginHistory: [
      {
        id: 'log-01',
        timestamp: '17 Nov 2026, 09:30 AM',
        ip: '103.21.58.12',
        device: 'Dell OptiPlex 7090',
        browser: 'Chrome 130',
        location: 'Patna, Bihar',
        status: 'success',
      },
    ],
  },
} as const;

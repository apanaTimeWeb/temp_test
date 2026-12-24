// utils/superadmin_integrations_providerKeyHelpers.ts
// RESPONSIBILITY: Pure provider key, plan code, and entitlement key mapping helpers (Rule 75 <= 120L).

const PROVIDER_KEY_ALIASES: Readonly<Record<string, string>> = {
  WHATSAPP: 'META_WHATSAPP',
  META_WHATSAPP: 'META_WHATSAPP',
  TWILIO: 'TWILIO_SMS',
  SMS: 'TWILIO_SMS',
  TWILIO_SMS: 'TWILIO_SMS',
  RAZORPAY: 'RAZORPAY',
  STRIPE: 'STRIPE',
  MSG91: 'MSG91',
  SMTP: 'SMTP',
  SENDGRID: 'SENDGRID',
  EMAIL: 'SENDGRID',
  R2: 'R2',
  S3: 'S3',
  BARCODE: 'BARCODE',
  QR: 'BARCODE',
  BIOMETRIC: 'BIOMETRIC',
};

export function resolveBackendProviderKey(idOrKey: string): string {
  const cleaned = idOrKey.trim().toUpperCase().replace(/^GW_/, '').replace(/[^A-Z0-9_]/g, '_');
  if (Object.hasOwn(PROVIDER_KEY_ALIASES, cleaned)) {
    return PROVIDER_KEY_ALIASES[cleaned];
  }
  for (const [alias, canonical] of Object.entries(PROVIDER_KEY_ALIASES)) {
    if (cleaned.includes(alias)) return canonical;
  }
  return cleaned;
}

export function resolveBackendPlanCode(planId: string): 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE' {
  const upper = planId.toUpperCase();
  if (upper.includes('FREE')) return 'FREE';
  if (upper.includes('ENTERPRISE')) return 'ENTERPRISE';
  if (upper.includes('PRO') || upper.includes('GROWTH')) return 'PRO';
  return 'STARTER';
}

export function toFrontendEntitlementKey(backendKey: string): string {
  const lower = backendKey.toLowerCase();
  if (lower === 'meta_whatsapp') return 'whatsapp';
  if (lower === 'twilio_sms') return 'msg91';
  return lower;
}

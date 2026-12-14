// RESPONSIBILITY: Notification templates for Superadmin Communication.
// FLOW: Constants -> Templates -> views/mocks.

import type { NotificationTemplate } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';

export const ACCOUNT_NOTIFICATION_TEMPLATES: ReadonlyArray<NotificationTemplate> = [
  {
    id: 'tmpl-01',
    category: 'ADMIN_INVITATION',
    name: 'Admin Invitations',
    description: 'Sent when SuperAdmin provisions or invites a new Library Owner or Admin',
    defaultPriority: 'HIGH',
    supportedChannels: ['EMAIL', 'SMS', 'WHATSAPP'],
    variables: ['admin_name', 'library_name', 'invite_link', 'temporary_password', 'support_email'],
    active: true,
    lastModified: '2026-11-20',
    modifiedBy: 'SuperAdmin System',
    channelTemplates: {
      email: {
        channel: 'EMAIL',
        enabled: true,
        subject: 'Welcome to Smart Library 360 - Complete Your Admin Setup for {{library_name}}',
        body: 'Hello {{admin_name}},\n\nYou have been invited as an Administrator for {{library_name}} on Smart Library 360.\n\nPlease click the button below to set up your password and access your dashboard:\n{{invite_link}}\n\nYour temporary password: {{temporary_password}}\n\nIf you have any questions, reach out to {{support_email}}.',
      },
      sms: {
        channel: 'SMS',
        enabled: true,
        dltTemplateId: 'DLT-SMS-INV-1001',
        body: 'Hello {{admin_name}}, you are invited as Admin for {{library_name}}. Complete your setup: {{invite_link}} - SmartLib',
      },
      whatsapp: {
        channel: 'WHATSAPP',
        enabled: true,
        metaTemplateName: 'admin_onboarding_invite_v2',
        metaTemplateStatus: 'APPROVED',
        body: '👋 Hello *{{admin_name}}*,\n\nYou have been granted Admin access for *{{library_name}}*.\n\n🔗 Setup your portal: {{invite_link}}\n🔑 Temporary PIN: `{{temporary_password}}`\n\nWelcome aboard! 🚀',
      },
    },
  },
  {
    id: 'tmpl-02',
    category: 'WELCOME_MESSAGE',
    name: 'Welcome Message',
    description: 'Onboarding welcome message dispatched after account verification',
    defaultPriority: 'NORMAL',
    supportedChannels: ['EMAIL', 'WHATSAPP'],
    variables: ['admin_name', 'library_name', 'dashboard_url', 'guide_url'],
    active: true,
    lastModified: '2026-11-20',
    modifiedBy: 'SuperAdmin System',
    channelTemplates: {
      email: {
        channel: 'EMAIL',
        enabled: true,
        subject: 'Welcome to the Smart Library 360 Network, {{library_name}}!',
        body: 'Dear {{admin_name}},\n\nYour library account {{library_name}} is now live and fully activated. You can begin configuring your branches, slots, shifts, and member records.\n\nAccess Dashboard: {{dashboard_url}}\nRead Getting Started Guide: {{guide_url}}\n\nHappy managing!',
      },
      sms: {
        channel: 'SMS',
        enabled: false,
        body: 'Welcome to Smart Library 360! Your account {{library_name}} is now active. Dashboard: {{dashboard_url}}',
      },
      whatsapp: {
        channel: 'WHATSAPP',
        enabled: true,
        metaTemplateName: 'library_account_welcome_v1',
        metaTemplateStatus: 'APPROVED',
        body: '🎉 Welcome to *Smart Library 360*, *{{admin_name}}*!\n\nYour account for *{{library_name}}* is now active.\n\nReady to get started? Log in to your cockpit:\n{{dashboard_url}}\n\nNeed quick help? Reply HELP anytime.',
      },
    },
  },
  {
    id: 'tmpl-03',
    category: 'SUBSCRIPTION_EXPIRY_REMINDER',
    name: 'Subscription Expiry Reminder',
    description: 'Automated notification dispatched 7, 3, and 1 days prior to SaaS plan renewal',
    defaultPriority: 'HIGH',
    supportedChannels: ['EMAIL', 'SMS', 'WHATSAPP'],
    variables: ['library_name', 'plan_name', 'expiry_date', 'days_left', 'renewal_link', 'amount'],
    active: true,
    lastModified: '2026-11-20',
    modifiedBy: 'SuperAdmin System',
    channelTemplates: {
      email: {
        channel: 'EMAIL',
        enabled: true,
        subject: 'Urgent: Your {{plan_name}} Plan for {{library_name}} expires in {{days_left}} days',
        body: 'Dear {{library_name}} Team,\n\nYour subscription for {{plan_name}} will expire on {{expiry_date}} ({{days_left}} days remaining).\n\nTo ensure zero disruption to branch attendance, seat allocations, and member access, please renew today:\n{{renewal_link}}\n\nRenewal Amount: ₹{{amount}}',
      },
      sms: {
        channel: 'SMS',
        enabled: true,
        dltTemplateId: 'DLT-SMS-EXP-2002',
        body: 'Alert: Subscription for {{library_name}} expires on {{expiry_date}}. Renew now to avoid interruption: {{renewal_link}}',
      },
      whatsapp: {
        channel: 'WHATSAPP',
        enabled: true,
        metaTemplateName: 'subscription_expiry_alert_v3',
        metaTemplateStatus: 'APPROVED',
        body: '⚠️ *Subscription Renewal Notice*\n\nHi *{{library_name}}*, your *{{plan_name}}* plan is due to expire on *{{expiry_date}}* (in {{days_left}} days).\n\n💰 Renewal Fee: *₹{{amount}}*\n👉 Quick Renew: {{renewal_link}}\n\nAvoid any branch software interruptions.',
      },
    },
  },
  {
    id: 'tmpl-04',
    category: 'PAYMENT_REMINDER',
    name: 'Payment Reminder',
    description: 'Upcoming invoice payment reminder sent to library account billing contact',
    defaultPriority: 'HIGH',
    supportedChannels: ['EMAIL', 'SMS', 'WHATSAPP'],
    variables: ['library_name', 'invoice_number', 'amount', 'due_date', 'payment_link'],
    active: true,
    lastModified: '2026-11-20',
    modifiedBy: 'SuperAdmin System',
    channelTemplates: {
      email: {
        channel: 'EMAIL',
        enabled: true,
        subject: 'Payment Reminder: Invoice {{invoice_number}} for {{library_name}}',
        body: 'Dear Accounts Team,\n\nThis is a gentle reminder that invoice {{invoice_number}} of ₹{{amount}} for {{library_name}} is due on {{due_date}}.\n\nPlease complete your payment securely at: {{payment_link}}.',
      },
      sms: {
        channel: 'SMS',
        enabled: true,
        dltTemplateId: 'DLT-SMS-PAY-3003',
        body: 'Invoice {{invoice_number}} of Rs. {{amount}} for {{library_name}} is due on {{due_date}}. Pay here: {{payment_link}}',
      },
      whatsapp: {
        channel: 'WHATSAPP',
        enabled: true,
        metaTemplateName: 'invoice_payment_reminder_v1',
        metaTemplateStatus: 'APPROVED',
        body: '💳 *Invoice Payment Reminder*\n\nLibrary: *{{library_name}}*\nInvoice: *#{{invoice_number}}*\nAmount Due: *₹{{amount}}*\nDue Date: *{{due_date}}*\n\n🔗 Pay online in 1-click: {{payment_link}}',
      },
    },
  },
];

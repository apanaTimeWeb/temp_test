// RESPONSIBILITY: Billing/Branch notification templates for Superadmin Communication.
// FLOW: Constants -> Templates -> views/mocks.

import type { NotificationTemplate } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';

export const BILLING_BRANCH_NOTIFICATION_TEMPLATES: ReadonlyArray<NotificationTemplate> = [
  {
    id: 'tmpl-05',
    category: 'FAILED_PAYMENT_NOTIFICATION',
    name: 'Failed Payment Notification',
    description: 'Dispatched immediately when an automated card or UPI payment attempt fails',
    defaultPriority: 'URGENT',
    supportedChannels: ['EMAIL', 'SMS', 'WHATSAPP'],
    variables: ['library_name', 'invoice_number', 'amount', 'failure_reason', 'retry_payment_url'],
    active: true,
    lastModified: '2026-11-20',
    modifiedBy: 'SuperAdmin System',
    channelTemplates: {
      email: {
        channel: 'EMAIL',
        enabled: true,
        subject: 'Payment Failed: Action Required for Invoice {{invoice_number}}',
        body: 'Alert: Your recent automated transaction of ₹{{amount}} for invoice {{invoice_number}} could not be completed.\n\nReason: {{failure_reason}}\n\nPlease update your payment method or retry the transaction to prevent account lock: {{retry_payment_url}}',
      },
      sms: {
        channel: 'SMS',
        enabled: true,
        dltTemplateId: 'DLT-SMS-FAIL-4004',
        body: 'Payment failed for {{library_name}} (Inv {{invoice_number}}). Reason: {{failure_reason}}. Retry now: {{retry_payment_url}}',
      },
      whatsapp: {
        channel: 'WHATSAPP',
        enabled: true,
        metaTemplateName: 'payment_failed_urgent_v1',
        metaTemplateStatus: 'APPROVED',
        body: '🚨 *Urgent: Payment Failed*\n\nTransaction for *{{library_name}}* could not be processed.\n\n❌ Reason: {{failure_reason}}\n💵 Amount: ₹{{amount}}\n\n👉 Update card or pay via UPI: {{retry_payment_url}}',
      },
    },
  },
  {
    id: 'tmpl-06',
    category: 'BRANCH_CREATION_CONFIRMATION',
    name: 'Branch Creation Confirmation',
    description: 'Sent when a new branch location is successfully provisioned and linked to a library',
    defaultPriority: 'NORMAL',
    supportedChannels: ['EMAIL', 'WHATSAPP'],
    variables: ['library_name', 'branch_name', 'branch_code', 'branch_address', 'manager_name'],
    active: true,
    lastModified: '2026-11-20',
    modifiedBy: 'SuperAdmin System',
    channelTemplates: {
      email: {
        channel: 'EMAIL',
        enabled: true,
        subject: 'Branch Provisioned: {{branch_name}} is now live for {{library_name}}',
        body: 'Congratulations {{library_name}}!\n\nYour new branch {{branch_name}} (Code: {{branch_code}}) located at {{branch_address}} has been activated. Branch manager: {{manager_name}}.\n\nYou can now start allocating seats and shifts.',
      },
      sms: {
        channel: 'SMS',
        enabled: false,
        body: 'New branch {{branch_name}} provisioned for {{library_name}}. Code: {{branch_code}}.',
      },
      whatsapp: {
        channel: 'WHATSAPP',
        enabled: true,
        metaTemplateName: 'branch_creation_confirmed_v1',
        metaTemplateStatus: 'APPROVED',
        body: '🏢 *New Branch Activated!*\n\nLibrary: *{{library_name}}*\nBranch: *{{branch_name}}* ({{branch_code}})\nAssigned Manager: *{{manager_name}}*\n\nYour branch seat layout is ready for assignment! 🎯',
      },
    },
  },
];

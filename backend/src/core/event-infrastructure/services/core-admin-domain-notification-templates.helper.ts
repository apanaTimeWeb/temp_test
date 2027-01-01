// RESPONSIBILITY: Extended idempotent outbox-to-admin_notifications templates for Manager/Admin domain events (U00-B08).
// FLOW: core-admin-domain-notification-projector.service.ts -> mapExtendedAdminDomainEventTemplate

export interface ExtendedNotificationTemplate {
  readonly title: string;
  readonly message: string;
  readonly category: string;
  readonly priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  readonly icon: string;
  readonly actionLink: string;
  readonly targetRoles: readonly string[];
}

/** Maps additional Finance, Security, Assets, Attendance, Enquiry, Seat & Locker events into bell alerts. */
export function mapExtendedAdminDomainEventTemplate(
  eventType: string,
  payload: Readonly<Record<string, unknown>>,
  suffix: string,
): ExtendedNotificationTemplate | null {
  if (eventType.startsWith('FINANCE.REFUND.')) {
    return {
      title: eventType.endsWith('.CREATED') ? 'Refund Processed' : 'Refund Status Updated',
      message: `A member refund entry was recorded (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'FINANCE',
      priority: 'HIGH',
      icon: '💸',
      actionLink: '/admin/admin_finance/finance_refunds',
      targetRoles: ['ADMIN'],
    };
  }
  if (eventType.startsWith('FINANCE.AUTO_SUSPEND.')) {
    const restored = eventType.endsWith('.MEMBER_RESTORED');
    return {
      title: restored ? 'Member Restored From Suspension' : 'Member Auto-Suspended',
      message: restored
        ? `A suspended member account was restored${suffix}.`
        : `Auto-suspend rule executed on a member account${suffix}.`,
      category: 'FINANCE',
      priority: restored ? 'LOW' : 'HIGH',
      icon: restored ? '✅' : '⛔',
      actionLink: '/admin/admin_finance/finance_auto_suspend',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType.startsWith('FINANCE.REFERRAL.')) {
    return {
      title: eventType.endsWith('.VOUCHER_ISSUED') ? 'Referral Voucher Issued' : 'Referral Bonus Updated',
      message: `A referral bonus record changed (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'FINANCE',
      priority: eventType.endsWith('.VOUCHER_ISSUED') ? 'MEDIUM' : 'LOW',
      icon: '🎁',
      actionLink: '/admin/admin_members/members_referrals',
      targetRoles: ['ADMIN'],
    };
  }
  if (eventType.startsWith('ADMIN.SETTINGS_SECURITY.')) {
    const urgent = eventType.endsWith('.OTHER_SESSIONS_REVOKED') || eventType.endsWith('.POLICY_UPDATED');
    return {
      title: 'Security Settings Event',
      message: `A security event occurred (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'SECURITY',
      priority: urgent ? 'HIGH' : 'MEDIUM',
      icon: '🔐',
      actionLink: '/admin/admin_settings/settings_security',
      targetRoles: ['ADMIN'],
    };
  }
  if (eventType.startsWith('ADMIN.SETTINGS_BRANCHES.')) {
    return {
      title: 'Branch Settings Updated',
      message: `Branch configuration was updated${suffix}.`,
      category: 'SETTINGS',
      priority: 'LOW',
      icon: '🏢',
      actionLink: '/admin/admin_settings/settings_branches',
      targetRoles: ['ADMIN'],
    };
  }
  if (eventType.startsWith('ASSETS.REGISTER.')) {
    const deleted = eventType.endsWith('.DELETED');
    return {
      title: deleted ? 'Asset Removed' : 'Asset Register Updated',
      message: `An asset record changed (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'ASSETS',
      priority: deleted ? 'HIGH' : 'LOW',
      icon: deleted ? '🗑️' : '🪑',
      actionLink: '/admin/admin_accounting/assets_register',
      targetRoles: deleted ? ['ADMIN'] : ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType.startsWith('ADMIN.STAFF_ATTENDANCE.')) {
    const leaveReq = eventType.endsWith('.LEAVE_REQUESTED');
    return {
      title: leaveReq ? 'Staff Leave Requested' : 'Staff Attendance Updated',
      message: `Staff attendance activity recorded (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'STAFF',
      priority: leaveReq ? 'HIGH' : 'LOW',
      icon: leaveReq ? '📅' : '🕒',
      actionLink: '/admin/admin_staff/staff_attendance',
      targetRoles: ['ADMIN'],
    };
  }
  if (eventType.startsWith('MEMBER.ENQUIRY.')) {
    return {
      title: eventType.endsWith('.CREATED') ? 'New Admission Enquiry' : 'Enquiry Updated',
      message: `A member enquiry changed (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'MEMBERS',
      priority: eventType.endsWith('.CREATED') ? 'MEDIUM' : 'LOW',
      icon: '📝',
      actionLink: '/admin/admin_members/members_enquiries',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType === 'ADMIN.MEMBERS_DIRECTORY.CREATED') {
    return {
      title: 'New Member Admitted',
      message: `A new member admission was completed${suffix}.`,
      category: 'MEMBERS',
      priority: 'MEDIUM',
      icon: '🎓',
      actionLink: '/admin/admin_members/members_directory',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (
    eventType === 'ADMIN.SEATS_MATRIX.SEAT_VACATED' ||
    eventType === 'ADMIN.SEATS_MATRIX.STATUS_UPDATED' ||
    eventType === 'ADMIN.SEATS_MATRIX.SEAT_ALLOCATED' ||
    eventType === 'ADMIN.SEATS_MATRIX.SHIFT_UPDATED'
  ) {
    const label = eventType.endsWith('.SEAT_VACATED')
      ? 'Seat Vacated'
      : eventType.endsWith('.SEAT_ALLOCATED')
        ? 'Seat Allocated'
        : eventType.endsWith('.SHIFT_UPDATED')
          ? 'Shift Updated'
          : 'Seat Status Changed';
    return {
      title: label,
      message: `Seat matrix override recorded (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'OPERATIONS',
      priority: 'MEDIUM',
      icon: '💺',
      actionLink: '/admin/admin_seats/seats_matrix',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType.startsWith('ADMIN.LOCKERS_MATRIX.')) {
    return {
      title: 'Locker Inventory Updated',
      message: `A locker record changed (${eventType.split('.').pop() ?? 'UPDATED'})${suffix}.`,
      category: 'OPERATIONS',
      priority: payload.lostKeyReported === true ? 'HIGH' : 'LOW',
      icon: '🔒',
      actionLink: '/admin/admin_lockers/lockers_matrix',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType === 'FINANCE.PAYMENT.CREATED') {
    return {
      title: 'Fee Payment Recorded',
      message: `A member fee payment was recorded${suffix}.`,
      category: 'FINANCE',
      priority: 'LOW',
      icon: '💳',
      actionLink: '/admin/admin_finance/finance_payments',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType.startsWith('MEMBER.ID_CARD.')) {
    const printed = eventType.endsWith('.PRINTED');
    return {
      title: printed ? 'Member ID Card Printed' : 'Member ID Card Generated',
      message: printed
        ? `A member ID card was printed${suffix}.`
        : `A member ID card was generated${suffix}.`,
      category: 'MEMBERS',
      priority: 'LOW',
      icon: '🪪',
      actionLink: '/admin/admin_members/members_directory',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  if (eventType === 'MEMBER.PHOTO.UPLOADED' || eventType === 'MEMBER.DOCUMENT.UPLOADED') {
    const isPhoto = eventType === 'MEMBER.PHOTO.UPLOADED';
    return {
      title: isPhoto ? 'Member Photo Uploaded' : 'Member KYC Document Uploaded',
      message: isPhoto ? `A member profile photo was uploaded${suffix}.` : `A member KYC document was uploaded for verification${suffix}.`,
      category: 'MEMBERS',
      priority: isPhoto ? 'LOW' : 'MEDIUM',
      icon: isPhoto ? '📷' : '📄',
      actionLink: '/admin/admin_members/members_directory',
      targetRoles: ['ADMIN', 'MANAGER'],
    };
  }
  return null;
}

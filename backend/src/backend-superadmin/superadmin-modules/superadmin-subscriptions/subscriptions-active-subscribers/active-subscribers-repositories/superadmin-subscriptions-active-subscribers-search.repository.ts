// RESPONSIBILITY: Superadmin PostgreSQL repository for superadmin-subscriptions-active-subscribers-search.repository.
// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';
import type { SuperadminActiveSubscriberRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';

/**
 * superadmin-subscriptions-active-subscribers-search.repository implementation.
 */
@Injectable()
export class SuperadminSubscriptionsActiveSubscribersSearchRepository {
  constructor(private readonly readRepo: SuperadminSubscriptionsActiveSubscribersReadRepository) {}

  searchOverdueWithPhone(): readonly SuperadminActiveSubscriberRecord[] {
    return this.readRepo
      .all()
      .filter((r) => r.status === 'Overdue' && typeof r.phone === 'string' && r.phone.trim().length > 0);
  }
}

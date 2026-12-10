// RESPONSIBILITY: Persistence layer for subscriptions-active-subscribers (search): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: services -> SuperadminSubscriptionsActiveSubscribersSearchRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';

import type { SuperadminActiveSubscriberRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

/**
 * superadmin-subscriptions-active-subscribers-search.repository implementation.
 */
@Injectable()
export class SuperadminSubscriptionsActiveSubscribersSearchRepository {
  constructor(private readonly readRepo: SuperadminSubscriptionsActiveSubscribersReadRepository) {}

  /**
   * @description Executes searchOverdueWithPhone operation.
   * @returns Operation result.
   */
  searchOverdueWithPhone(): readonly SuperadminActiveSubscriberRecord[] {
    return this.readRepo
      .all()
      .filter((r) => r.status === 'Overdue' && typeof r.phone === 'string' && r.phone.trim().length > 0);
  }
}

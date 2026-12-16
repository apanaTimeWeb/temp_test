// RESPONSIBILITY: Parameterized search helpers for subscriptions-active-subscribers backed by PostgreSQL.
// FLOW: Services -> SuperadminSubscriptionsActiveSubscribersSearchRepository -> ReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';
import type { SuperadminActiveSubscriberRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

@Injectable()
export class SuperadminSubscriptionsActiveSubscribersSearchRepository {
  constructor(private readonly readRepo: SuperadminSubscriptionsActiveSubscribersReadRepository) {}

  async searchOverdueWithPhoneAsync(): Promise<readonly SuperadminActiveSubscriberRecord[]> {
    return this.readRepo.findOverdueWithPhoneAsync();
  }
}

import { Injectable } from '@nestjs/common';
import type { SuperadminActiveSubscriberRecord } from '../active-subscribers-types/superadmin-subscriptions-active-subscribers-types.ts';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from './superadmin-subscriptions-active-subscribers-read.repository.ts';

@Injectable()
export class SuperadminSubscriptionsActiveSubscribersSearchRepository {
  constructor(private readonly readRepo: SuperadminSubscriptionsActiveSubscribersReadRepository) {}

  searchOverdueWithPhone(): readonly SuperadminActiveSubscriberRecord[] {
    return this.readRepo
      .all()
      .filter((r) => r.status === 'Overdue' && typeof r.phone === 'string' && r.phone.trim().length > 0);
  }
}

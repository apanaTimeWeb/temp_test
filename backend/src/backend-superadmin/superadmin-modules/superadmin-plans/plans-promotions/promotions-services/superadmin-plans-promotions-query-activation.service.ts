// RESPONSIBILITY: Bind promotion read service (filtered listPage, detailWithUsage, planOptions) to verified platform permissions.
// FLOW: HttpBoundary | runtime.factory -> QueryActivationService -> VerifiedReadSource | CorePlatformCommandPolicyService

import { InternalServerErrorException } from '@nestjs/common';

import { own, uuid, type PromotionSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';
import {
  SuperadminPlansPromotionsReadService,
  type MasterPromotionSource,
  type PromotionAuthority,
} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-read.service.js';

import type { CorePlatformCommandPolicyService } from '@/core/authorization/services/core-platform-command-policy.service.js';
import type {
  PromotionListFilterInput,
  PromotionListItem,
  PromotionNumberedPage,
  PromotionPage,
} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-read.repository.js';
import type { PromotionPlanOption } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-summary.helpers.js';
import type { WriteTransaction } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-write.repository.js';

interface VerifiedReadSource extends MasterPromotionSource {
  transaction<T>(isolation: 'REPEATABLE READ', work: (tx: WriteTransaction) => Promise<T>): Promise<T>;
}
interface ReadRequest { readonly actorId: string; readonly accessToken: string; }

export class SuperadminPlansPromotionsQueryActivationService {
  private readonly listPermission: string;
  private readonly detailPermission: string;

  constructor(
    private readonly source: VerifiedReadSource,
    private readonly masterDatabase: string,
    private readonly policy: Pick<CorePlatformCommandPolicyService, 'authorize'>,
    config: { readonly listPermission: string; readonly detailPermission: string },
  ) {
    const valid = (x: unknown): x is string => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(x);
    if (!valid(config.listPermission) || !valid(config.detailPermission)) {
      throw new InternalServerErrorException('PROMOTIONS.QUERY.CONFIG_INVALID');
    }
    this.listPermission = config.listPermission;
    this.detailPermission = config.detailPermission;
  }

  private bind(request: ReadRequest): SuperadminPlansPromotionsReadService {
    const actorId = own(request, 'actorId', 'PROMOTIONS.QUERY.FORBIDDEN');
    const token = own(request, 'accessToken', 'PROMOTIONS.QUERY.FORBIDDEN');
    if (!uuid(actorId) || typeof token !== 'string' || token.length === 0 || token.length > 16384 || !this.source.isInitialized || this.source.options.type !== 'postgres' || this.source.options.database !== this.masterDatabase) {
      throw new InternalServerErrorException('PROMOTIONS.QUERY.FORBIDDEN');
    }
    const authority: PromotionAuthority = {
      authorize: async (operation, id) =>
        this.source.transaction('REPEATABLE READ', async (tx) => {
          if (tx.queryRunner?.isTransactionActive !== true) throw new InternalServerErrorException('PROMOTIONS.QUERY.TRANSACTION_REQUIRED');
          await tx.query('SET TRANSACTION READ ONLY');
          const grant = await this.policy.authorize(tx, token, operation === 'READ_PROMOTIONS' ? this.listPermission : this.detailPermission, false);
          if (tx.queryRunner?.isTransactionActive !== true || grant.actorId !== actorId) {
            throw new InternalServerErrorException('PROMOTIONS.QUERY.FORBIDDEN');
          }
          return Object.freeze({ actorId, allowed: true, promotionId: id });
        }),
    };
    return new SuperadminPlansPromotionsReadService(this.source, this.masterDatabase, authority);
  }

  async list(request: ReadRequest, input: unknown = {}): Promise<PromotionPage> {
    return this.bind(request).list(input);
  }
  async listPage(request: ReadRequest, input: PromotionListFilterInput = {}): Promise<PromotionNumberedPage> {
    return this.bind(request).listPage(input);
  }
  async detail(request: ReadRequest, id: unknown): Promise<PromotionSnapshot | null> {
    return this.bind(request).detail(id);
  }
  async detailWithUsage(request: ReadRequest, id: unknown): Promise<PromotionListItem | null> {
    return this.bind(request).detailWithUsage(id);
  }
  async listPlanOptions(request: ReadRequest): Promise<readonly PromotionPlanOption[]> {
    return this.bind(request).listPlanOptions();
  }
}

import { Injectable } from '@nestjs/common';

export interface ApiRateLimitPolicyEntityRecord {
  readonly planCode: string;
  readonly requestsPerMinute: number;
  readonly burstLimit: number;
  readonly updatedAt: string;
}

@Injectable()
export class SuperadminApiRateLimitsPolicyRepository {
  private readonly policies = new Map<string, ApiRateLimitPolicyEntityRecord>();

  findAll(): ApiRateLimitPolicyEntityRecord[] {
    return Array.from(this.policies.values());
  }

  save(record: ApiRateLimitPolicyEntityRecord): ApiRateLimitPolicyEntityRecord {
    this.policies.set(record.planCode, record);
    return record;
  }
}

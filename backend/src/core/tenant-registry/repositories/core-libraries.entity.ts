// RESPONSIBILITY: MASTER_DB persistence schema for libraries; owned exclusively by platform tenant-registry.
import { Entity, Column, Unique, Check, Index } from 'typeorm';
import { BaseMasterEntity } from '../../entities/base-master.entity.js';

@Entity("libraries")
@Unique("UQ_libraries_code", ["code"])
@Check("CHK_libraries_rule_1", "revision>=0")
@Check("CHK_libraries_rule_2", "status IN ('DRAFT','ACTIVE','TRIAL','MAINTENANCE','SUSPENDED')")
@Check("CHK_libraries_rule_3", "status = 'DRAFT' OR (timezone IS NOT NULL AND length(btrim(timezone)) > 0)")
@Check("CHK_libraries_rule_4", "length(btrim(code)) > 0")
@Check("CHK_libraries_rule_5", "length(btrim(name)) > 0")
@Check("CHK_libraries_rule_6", "length(btrim(city)) > 0")
@Index("IDX_libraries_status", ["status"])
@Index("IDX_libraries_created_at", ["createdAt"])
export class CoreLibrariesEntity extends BaseMasterEntity {
  @Column({"name":"code","type":"text","nullable":false})
  declare code: string;

  @Column({"name":"name","type":"text","nullable":false})
  declare name: string;

  @Column({"name":"city","type":"text","nullable":false})
  declare city: string;

  @Column({"name":"state","type":"text","nullable":true})
  declare state: string | null;

  @Column({"name":"address","type":"text","nullable":true})
  declare address: string | null;

  @Column({"name":"postal_code","type":"text","nullable":true})
  declare postalCode: string | null;

  @Column({"name":"country_code","type":"text","nullable":true})
  declare countryCode: string | null;

  @Column({"name":"legal_business_name","type":"text","nullable":true})
  declare legalBusinessName: string | null;

  @Column({"name":"owner_name","type":"text","nullable":true})
  declare ownerName: string | null;

  @Column({"name":"contact_email","type":"text","nullable":true})
  declare contactEmail: string | null;

  @Column({"name":"contact_phone","type":"text","nullable":true})
  declare contactPhone: string | null;

  @Column({"name":"tax_registration_number","type":"text","nullable":true})
  declare taxRegistrationNumber: string | null;

  @Column({"name":"timezone","type":"text","nullable":true})
  declare timezone: string | null;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;

  @Column({"name":"revision","type":"int","nullable":false})
  declare revision: number;

  @Column({"name":"website_url","type":"text","nullable":true})
  declare websiteUrl: string | null;
}

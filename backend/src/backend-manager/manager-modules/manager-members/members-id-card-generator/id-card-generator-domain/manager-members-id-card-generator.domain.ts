// RESPONSIBILITY: Domain contracts for manager member ID card generation & printing.
// FLOW: ManagerMembersIdCardGeneratorCommandController | ManagerMembersIdCardGeneratorQueryController | ManagerMembersIdCardGeneratorRepository | ManagerMembersIdCardGeneratorService -> manager-members-id-card-generator.domain.ts

export interface ManagerMemberIdCardDomain {
  id: string;
  branchId: string;
  memberId: string;
  memberName: string;
  smartId: string;
  phone: string;
  shift: string;
  seat: string;
  cardNumber: string;
  qrPayload: string;
  templateCode: string;
  issuedDate: string;
  expiryDate: string | null;
  printCount: number;
  status: string;
  wifiPassword?: string | null;
}

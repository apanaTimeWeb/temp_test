// RESPONSIBILITY: Signed compact opaque QR token helper for member ID cards delegating to shared core signer/verifier (U12/U26).
// FLOW: ManagerMembersIdCardGeneratorRepository.generateCard -> buildSignedIdCardQrPayload -> core/utils/qr-id-token.utils.ts

import { signIdCardQrPayload, verifySignedIdCardQrPayload } from '@/core/utils/qr-id-token.utils.js';

import { MANAGER_ID_CARD_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';

/** Emits compact HMAC-SHA256 signed token `idc1.<payload>.<sig>` without disclosing internal libraryId UUIDs. */
export function buildSignedIdCardQrPayload(input: {
  readonly cardId: string;
  readonly cardNumber: string;
  readonly smartId: string;
  readonly issuedDate: string;
}): string {
  return signIdCardQrPayload({
    ...input,
    maxLength: MANAGER_ID_CARD_LIMITS.QR_PAYLOAD_MAX,
  });
}

export { verifySignedIdCardQrPayload };

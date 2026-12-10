// RESPONSIBILITY: Request/response contract for messaging-wallets-credit-overview (projection response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminMessagingWalletsCreditOverviewQueryService | SuperadminMessagingWalletsCreditOverviewRepository -> superadmin-messaging-wallets-credit-overview-projection-response.dto.ts

export interface MessagingWalletCreditProjectionItemDto {
  readonly channel: 'SMS' | 'WHATSAPP' | 'EMAIL';
  readonly availableCredits: number;
  readonly reservedCredits: number;
  readonly lowBalanceThreshold: number;
}

export interface SuperadminMessagingWalletsCreditOverviewProjectionResponseDto {
  readonly generatedAt: string;
  readonly channels: readonly MessagingWalletCreditProjectionItemDto[];
}

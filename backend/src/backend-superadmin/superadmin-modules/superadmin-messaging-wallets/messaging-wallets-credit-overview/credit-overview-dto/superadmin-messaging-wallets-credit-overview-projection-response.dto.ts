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

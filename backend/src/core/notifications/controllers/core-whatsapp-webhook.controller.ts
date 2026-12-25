// RESPONSIBILITY: Public Meta WhatsApp webhook controller with fail-closed verify-token and HMAC-SHA256 verification.
// FLOW: Meta Graph webhook -> GET challenge OR POST rawBody+signature verify -> CoreWhatsappWebhookService

import { createHash, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Query,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';

import { verifyWhatsappWebhookSignature } from '@/core/notifications/adapters/core-whatsapp-webhook-signature.helper.js';
import { CoreWhatsappWebhookService } from '@/core/notifications/services/core-whatsapp-webhook.service.js';

export interface WhatsappWebhookRequest {
  readonly rawBody?: unknown;
  readonly headers: Readonly<Record<string, string | readonly string[] | undefined>>;
}

function readEnv(key: string): string {
  const value = process.env[key];
  return typeof value === 'string' ? value.trim() : '';
}

function readSingleHeader(headers: WhatsappWebhookRequest['headers'], name: string): string | undefined {
  const value = headers[name];
  return typeof value === 'string' ? value : undefined;
}

function verifyTokenConstantTime(provided: string, expected: string): boolean {
  const providedDigest = createHash('sha256').update(provided, 'utf8').digest();
  const expectedDigest = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

@Controller('api/v1/webhooks/whatsapp')
export class CoreWhatsappWebhookController {
  constructor(
    @Inject(CoreWhatsappWebhookService) private readonly webhookService: CoreWhatsappWebhookService,
  ) {}

  /** Verifies Meta webhook subscription challenge using constant-time token comparison. */
  @Get()
  @HttpCode(HttpStatus.OK)
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  verifyChallenge(
    @Query('hub.mode') mode: unknown,
    @Query('hub.verify_token') verifyToken: unknown,
    @Query('hub.challenge') challenge: unknown,
  ): string {
    const expectedToken = readEnv('WHATSAPP_WEBHOOK_VERIFY_TOKEN');
    if (!expectedToken) {
      throw new ServiceUnavailableException({
        message: 'WhatsApp webhook verification is not configured',
        errorCode: 'WHATSAPP.WEBHOOK.NOT_CONFIGURED',
      });
    }
    const valid =
      mode === 'subscribe' &&
      typeof verifyToken === 'string' &&
      verifyToken.length > 0 &&
      typeof challenge === 'string' &&
      verifyTokenConstantTime(verifyToken, expectedToken);
    if (!valid) {
      throw new ForbiddenException({
        message: 'Invalid webhook verification token',
        errorCode: 'WHATSAPP.WEBHOOK.VERIFY_FAILED',
      });
    }
    return challenge;
  }

  /** Verifies X-Hub-Signature-256 over req.rawBody and syncs delivery statuses forward-only. */
  @Post()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async receiveWebhook(@Req() req: WhatsappWebhookRequest): Promise<{ received: true; updated: number }> {
    const appSecret = readEnv('WHATSAPP_WEBHOOK_APP_SECRET') || readEnv('WHATSAPP_APP_SECRET');
    if (!appSecret) {
      throw new ServiceUnavailableException({
        message: 'WhatsApp webhook secret is not configured',
        errorCode: 'WHATSAPP.WEBHOOK.NOT_CONFIGURED',
      });
    }
    if (!Buffer.isBuffer(req.rawBody) || req.rawBody.length === 0) {
      throw new BadRequestException({
        message: 'Raw request body is required for webhook signature verification',
        errorCode: 'WHATSAPP.WEBHOOK.RAW_BODY_MISSING',
      });
    }
    const signatureHeader = readSingleHeader(req.headers, 'x-hub-signature-256');
    if (!verifyWhatsappWebhookSignature({ rawBody: req.rawBody, signatureHeader, appSecret })) {
      throw new UnauthorizedException({
        message: 'Invalid webhook signature',
        errorCode: 'WHATSAPP.WEBHOOK.SIGNATURE_INVALID',
      });
    }
    let payload: unknown;
    try {
      payload = JSON.parse(req.rawBody.toString('utf8'));
    } catch {
      throw new BadRequestException({
        message: 'Invalid JSON webhook payload',
        errorCode: 'WHATSAPP.WEBHOOK.PAYLOAD_INVALID',
      });
    }
    const { updated } = await this.webhookService.syncDeliveryStatuses(payload);
    return { received: true, updated };
  }
}

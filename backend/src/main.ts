// RESPONSIBILITY: Start the approved, loopback-only Plans Nest host with fail-closed readiness and cleanup.
// No automatic DDL, tenant connection creation, financial lifecycle, or credential issuance.
import 'reflect-metadata';
import { LibrariesOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/libraries-overview.module.js';
import { bindLibraryRuntime } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-runtime.factory.js';
import { CorePlatformAccessTokenService } from '@/core/identity/services/core-platform-access-token.service.js';
import { CorePlatformRequestService } from '@/core/http/services/core-platform-request.service.js';
import { CorePlatformRateLimitService } from '@/core/http/services/core-platform-rate-limit.service.js';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { JwtService } from '@nestjs/jwt';
import { Redis } from 'ioredis';
import helmet from 'helmet';
import { pathToFileURL } from 'node:url';
import { AppModule } from '@/app.module.js';
import { readPlansHostConfig } from '@/core/host/config/core-plans-host.config.js';
import { createMasterDataSource } from '@/core/database/typeorm-master-data-source.js';
import { CoreHostReadinessService } from '@/core/host/services/core-host-readiness.service.js';
import { CorePlatformIngressMiddleware, type IngressRequest, type IngressResponse } from '@/core/http/middleware/core-platform-ingress.middleware.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { createCoreWinstonLogger } from '@/core/observability/logger/core-winston-logger.js';
import {
  ensureRequestId,
  extractActorContext,
  extractClientIp,
  hashClientIp,
  maskClientIp,
  resolveSlowRequestThresholdMs,
  sanitizeLogPath,
  sanitizeUserAgent,
  type LoggableRequestLike,
  type LoggableResponseLike,
} from '@/core/observability/logger/core-request-log.utils.js';
import { CoreIoredisCommandAdapter, type IoredisCommandClient } from '@/core/redis/adapters/core-ioredis-command.adapter.js';
import { CoreNoopRedisCommandAdapter } from '@/core/redis/adapters/core-noop-command.adapter.js';
import { createCoreAuthCacheAdapter } from '@/core/authorization/services/core-auth-cache.port.js';
import { ALL_TENANT_ENTITLEMENTS_CACHE_PREFIX, tenantEntitlementCachePrefix } from '@/core/feature-governance/core-feature-entitlement.service.js';
import { CoreIdempotencyRedisLeaseService, type RedisLeaseCommandPort } from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
import { CoreAdminDomainEventConsumerService } from '@/core/event-infrastructure/services/core-admin-domain-event-consumer.service.js';
import { CoreAdminDomainNotificationProjectorService } from '@/core/event-infrastructure/services/core-admin-domain-notification-projector.service.js';
import { CoreAdminFraudAlertProjectorService } from '@/core/event-infrastructure/services/core-admin-fraud-alert-projector.service.js';
import { CoreExternalNotificationDispatcherService } from '@/core/notifications/services/core-external-notification-dispatcher.service.js';
import { AdminDomainOutboxDispatchService } from '@/core/event-infrastructure/services/core-admin-domain-outbox-dispatch.service.js';
import { AuthDomainOutboxDispatchService } from '@/core/event-infrastructure/services/core-auth-domain-outbox-dispatch.service.js';
import { CoreResourceChangeOutboxDispatchService } from '@/core/event-infrastructure/services/core-resource-change-outbox-dispatch.service.js';
import { CoreResourceChangeOutboxWorker } from '@/core/event-infrastructure/services/core-resource-change-outbox-worker.service.js';
import { SuperadminDomainOutboxDispatchService } from '@/core/event-infrastructure/services/core-superadmin-domain-outbox-dispatch.service.js';
import { CoreBackgroundSchedulerService } from '@/core/scheduler/core-background-scheduler.service.js';
import { randomUUID } from 'node:crypto';
import { executeLocalPgDumpAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-engine.helper.js';
import { SuperadminPlansModule } from '@/backend-superadmin/superadmin-modules/superadmin-plans/superadmin-plans.module.js';
import { SuperadminSubscriptionsOverviewPlanReferenceRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-plan-reference.repository.js';
import { SuperadminSubscriptionsOverviewBootstrapRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-bootstrap.repository.js';
export async function bootstrapPlansHost(): Promise<{ stop(): Promise<void> }> {
    const winstonLogger = createCoreWinstonLogger();
    Logger.overrideLogger(winstonLogger);
    const c = readPlansHostConfig(process.env), logger = new Logger('PlansHost'), source = createMasterDataSource(c.database, c.master);
    const envRedisUrl = process.env.REDIS_URL?.trim();
    const effectiveRedisUrl = envRedisUrl || c.redis?.url;
    const useRedis = process.env.REDIS_ENABLED !== 'false' && Boolean(effectiveRedisUrl);
    const isTlsRedis = Boolean(effectiveRedisUrl?.startsWith('rediss://'));
    const redis = useRedis && effectiveRedisUrl
        ? new Redis(effectiveRedisUrl, { ...(isTlsRedis ? { tls: { ca: c.redis.ca, rejectUnauthorized: true } } : {}), lazyConnect: true, connectTimeout: c.redis.connectTimeout, commandTimeout: c.redis.commandTimeout, enableOfflineQueue: false, autoResendUnfulfilledCommands: false, maxRetriesPerRequest: 0, retryStrategy: () => null })
        : null;
    redis?.on('error', () => logger.warn('REDIS.CLIENT.UNAVAILABLE'));
    let readiness: CoreHostReadinessService | undefined, ingress: CorePlatformIngressMiddleware | undefined;
    let app: NestExpressApplication | undefined, worker: CoreResourceChangeOutboxWorker | undefined, superadminWorker: CoreResourceChangeOutboxWorker | undefined, adminWorker: CoreResourceChangeOutboxWorker | undefined, authWorker: CoreResourceChangeOutboxWorker | undefined, scheduler: CoreBackgroundSchedulerService | undefined, stopping: Promise<void> | undefined;
    const stop = (): Promise<void> => stopping ??= (async () => { readiness?.beginDrain(); ingress?.beginDrain(); scheduler?.stop(); try { await Promise.all([worker?.stop(), superadminWorker?.stop(), adminWorker?.stop(), authWorker?.stop()]); } finally { try { await app?.close(); } finally { redis?.disconnect(); if (source.isInitialized) await source.destroy(); } } })();
    try {
        await source.initialize();
        let activeRedis: Redis | null = null;
        if (redis) {
            try {
                await redis.connect();
                activeRedis = redis;
            } catch {
                logger.warn('REDIS.UNAVAILABLE.RUNNING_WITHOUT_REDIS');
                redis.disconnect();
            }
        }
        readiness = new CoreHostReadinessService(source, activeRedis, c.database.masterDatabase, c.permissionKeys, Boolean(c.libraries));
        if (!(await readiness.check()).ready) throw Error('HOST.READINESS.FAILED');
        const command: RedisLeaseCommandPort = activeRedis ? new CoreIoredisCommandAdapter(activeRedis) : new CoreNoopRedisCommandAdapter();
        const gate = new CorePlatformIngressMiddleware(command, c.ingress); ingress = gate;
        const plansRedisClient: IoredisCommandClient = activeRedis ?? {
            status: 'ready',
            options: { commandTimeout: 1000, enableOfflineQueue: false, autoResendUnfulfilledCommands: false, maxRetriesPerRequest: 0 },
            call: (cmd: string, ...args: string[]) => command.sendCommand([cmd, ...args]),
        };
        const authCache = createCoreAuthCacheAdapter(activeRedis, `${c.ingress.namespace}:auth`);
        const plans = await SuperadminPlansModule.register(source, new JwtService(), plansRedisClient, c.plans, new SuperadminSubscriptionsOverviewPlanReferenceRepository(c.database.masterDatabase), code => logger.warn(code), async () => {
            try {
                await Promise.all([
                    authCache.delByPrefix(ALL_TENANT_ENTITLEMENTS_CACHE_PREFIX),
                    authCache.del('features:states:all'),
                ]);
            } catch {
                logger.warn('PLANS.ENTITLEMENT_CACHE.INVALIDATE_FAILED');
            }
        });
        let libraries;
        const sharedRateLimitService = new CorePlatformRateLimitService(command, c.plans.rate);
        if (c.libraries) {
            const identity = new CorePlatformAccessTokenService(new JwtService(), c.plans.identity);
            const requests = new CorePlatformRequestService(identity, sharedRateLimitService);
            const subscriptionBootstrap = new SuperadminSubscriptionsOverviewBootstrapRepository(c.database.masterDatabase);
            const runtime = await bindLibraryRuntime(source, identity, command, c.libraries, code => logger.warn(code), async libraryId => {
                try {
                    await authCache.delByPrefix(tenantEntitlementCachePrefix(libraryId));
                } catch {
                    logger.warn('LIBRARY.ENTITLEMENT_CACHE.INVALIDATE_FAILED');
                }
            }, async (tx, subInput) => {
                await subscriptionBootstrap.attachInitialSubscription(tx, subInput);
            }, async userIds => {
                try {
                    await Promise.allSettled(userIds.flatMap(uid => {
                        const norm = uid.toLowerCase();
                        return [
                            authCache.delByPrefix(`session:${norm}:`),
                            authCache.delByPrefix(`perms:${norm}:`),
                        ];
                    }));
                } catch {
                    logger.warn('LIBRARY.USER_AUTH_CACHE.INVALIDATE_FAILED');
                }
            });
            libraries = LibrariesOverviewModule.register(identity, requests, runtime);
        }
        const managerIdempotencyLease = activeRedis
            ? new CoreIdempotencyRedisLeaseService(command, { namespace: `${c.ingress.namespace}:mgr`, ttlMs: 30000 })
            : undefined;
        const managerSystemStatusProbe = {
            check: async () => {
                let redisOk = false;
                if (activeRedis && activeRedis.status === 'ready') {
                    try { redisOk = (await activeRedis.ping()) === 'PONG'; } catch { redisOk = false; }
                }
                return { redis: redisOk, outboxWorkersActive: Boolean(c.outbox.enabled && worker && adminWorker && authWorker) };
            },
        };
        app = await NestFactory.create<NestExpressApplication>(AppModule.register(source, plans, readiness, libraries, undefined, undefined, undefined, undefined, authCache, managerIdempotencyLease, managerSystemStatusProbe, sharedRateLimitService), { bodyParser: false, rawBody: true, abortOnError: false, logger: winstonLogger });
        app.useLogger(winstonLogger);
        const httpLogger = new Logger('HTTP');
        const slowRequestThresholdMs = resolveSlowRequestThresholdMs();
        app.use((req: LoggableRequestLike, res: LoggableResponseLike & { statusCode?: number; on?(ev: string, cb: () => void): void }, next: () => void) => {
            const startedAt = Date.now();
            const requestId = ensureRequestId(req, res);
            res.on?.('finish', () => {
                const status = res.statusCode ?? 200;
                const durationMs = Date.now() - startedAt;
                const method = req.method ?? 'GET';
                const path = sanitizeLogPath(req.originalUrl ?? req.url);
                if (path === '/health/live' && status < 400) return;
                const ip = extractClientIp(req);
                const isSlow = durationMs >= slowRequestThresholdMs;
                const meta = {
                    event: isSlow ? 'HTTP.SLOW_REQUEST' : 'HTTP.REQUEST',
                    requestId,
                    method,
                    path,
                    statusCode: status,
                    durationMs,
                    ip: maskClientIp(ip),
                    ipHash: hashClientIp(ip),
                    userAgent: sanitizeUserAgent(req),
                    ...extractActorContext(req),
                };
                const message = `${method} ${path} ${status} - ${durationMs}ms`;
                if (status >= 500) {
                    httpLogger.error({ message, ...meta });
                } else if (status >= 400 || isSlow) {
                    httpLogger.warn({ message, ...meta });
                } else {
                    httpLogger.log({ message, ...meta });
                }
            });
            next();
        });
        app.set('trust proxy', resolveTrustProxy(process.env.TRUST_PROXY)); app.use(helmet());
        const corsAllowedOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? '')
            .split(',')
            .map((origin) => origin.trim())
            .filter((origin) => origin.length > 0 && origin !== '*');
        if (corsAllowedOrigins.length > 0) {
            const allowedOriginSet = new Set(corsAllowedOrigins);
            app.enableCors({
                origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
                    if (!origin || allowedOriginSet.has(origin)) {
                        callback(null, true);
                        return;
                    }
                    callback(null, false);
                },
                credentials: true,
                methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
                allowedHeaders: [
                    'Content-Type',
                    'Authorization',
                    'Idempotency-Key',
                    'X-Idempotency-Key',
                    'X-CSRF-Token',
                    'X-Library-Id',
                    'Accept-Language',
                    'X-Request-Id',
                ],
            });
        }
        app.use((req: IngressRequest, res: IngressResponse, next: () => void) => { void gate.handle(req, res, next); });
        app.useBodyParser('json', { limit: '128kb', strict: true }); app.useGlobalFilters(new CoreApiExceptionFilter()); app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
        const server = app.getHttpServer() as import('node:http').Server; server.headersTimeout = 10000; server.requestTimeout = 30000; server.keepAliveTimeout = 5000; server.maxHeadersCount = 100;
        await app.listen(c.port, '127.0.0.1');
        if (c.outbox.enabled && activeRedis !== null) {
            worker = new CoreResourceChangeOutboxWorker(new CoreResourceChangeOutboxDispatchService(source, command, c.outbox), c.outbox, signal => { if (signal !== 'PUBLISHED') logger.warn(signal); });
            worker.start();
            superadminWorker = new CoreResourceChangeOutboxWorker(
                new SuperadminDomainOutboxDispatchService(source, command, {
                    masterDatabase: c.database.masterDatabase,
                    streamKey: `${c.outbox.streamKey}:superadmin`,
                    maxAttempts: c.outbox.maxAttempts,
                    retryBaseMs: c.outbox.retryBaseMs,
                    retryMaxMs: c.outbox.retryMaxMs,
                }),
                c.outbox,
                signal => { if (signal !== 'PUBLISHED') logger.warn(`SUPERADMIN_OUTBOX.${signal}`); },
            );
            superadminWorker.start();
            const adminNotificationDispatcher = new CoreExternalNotificationDispatcherService({
                dataSource: source,
                logger: new Logger('ExternalNotificationDispatcher'),
            });
            const adminNotificationProjector = new CoreAdminDomainNotificationProjectorService({
                dataSource: source,
                logger: new Logger('AdminNotificationProjector'),
            });
            const adminFraudAlertProjector = new CoreAdminFraudAlertProjectorService({
                dataSource: source,
                logger: new Logger('AdminFraudAlertProjector'),
            });
            const adminEventConsumer = new CoreAdminDomainEventConsumerService({
                logger: new Logger('AdminDomainConsumer'),
                notificationDispatcher: adminNotificationDispatcher,
                notificationProjector: adminNotificationProjector,
                fraudAlertProjector: adminFraudAlertProjector,
            });
            adminWorker = new CoreResourceChangeOutboxWorker(
                new AdminDomainOutboxDispatchService(source, command, {
                    masterDatabase: c.database.masterDatabase,
                    streamKey: `${c.outbox.streamKey}:admin`,
                    maxAttempts: c.outbox.maxAttempts,
                    retryBaseMs: c.outbox.retryBaseMs,
                    retryMaxMs: c.outbox.retryMaxMs,
                }, event => adminEventConsumer.consume(event)),
                c.outbox,
                signal => { if (signal !== 'PUBLISHED') logger.warn(`ADMIN_OUTBOX.${signal}`); },
            );
            adminWorker.start();
            authWorker = new CoreResourceChangeOutboxWorker(
                new AuthDomainOutboxDispatchService(source, command, {
                    masterDatabase: c.database.masterDatabase,
                    streamKey: `${c.outbox.streamKey}:auth`,
                    maxAttempts: c.outbox.maxAttempts,
                    retryBaseMs: c.outbox.retryBaseMs,
                    retryMaxMs: c.outbox.retryMaxMs,
                }),
                c.outbox,
                signal => { if (signal !== 'PUBLISHED') logger.warn(`AUTH_OUTBOX.${signal}`); },
            );
            authWorker.start();
        }
        if (process.env.SCHEDULER_ENABLED === 'true') {
            scheduler = new CoreBackgroundSchedulerService(source, {
                onLog: (level, msg) => (level === 'warn' ? logger.warn(msg) : logger.log(msg)),
                onTenantSuspended: async (libraryId) => {
                    await authCache.delByPrefix(tenantEntitlementCachePrefix(libraryId));
                },
                onBackupScheduleDue: async (schedule) => {
                    const executionId = randomUUID();
                    try {
                        const artifact = await executeLocalPgDumpAsync(executionId, {
                            scope: schedule.scope,
                            libraryId: schedule.libraryId,
                        });
                        return {
                            status: 'COMPLETED',
                            executionId,
                            sizeBytes: artifact.sizeBytes,
                            sha256Checksum: artifact.sha256Checksum,
                            storageLocation: artifact.storageLocation,
                            totalRecords: artifact.dumpEntryCount,
                            durationSeconds: artifact.durationSeconds,
                        };
                    } catch (err) {
                        return {
                            status: 'FAILED',
                            executionId,
                            error: err instanceof Error ? err.message : 'BACKUP.SCHEDULED.FAILED',
                        };
                    }
                },
            });
            scheduler.start();
        }
        logger.log('PLANS.HOST.STARTED_LOOPBACK'); return Object.freeze({ stop });
    } catch (err) { logger.error(err instanceof Error ? err.stack ?? err.message : String(err)); try { await stop(); } catch { logger.error('HOST.CLEANUP.FAILED'); } throw Error('HOST.STARTUP.FAILED'); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { bootstrapPlansHost().then(host => { const stop = () => { void host.stop().then(() => { process.exitCode = 0; }, () => { process.exitCode = 1; }); }; process.once('SIGTERM', stop); process.once('SIGINT', stop); }).catch(() => { new Logger('PlansHost').error('HOST.STARTUP.FAILED'); process.exitCode = 1; }); }

function resolveTrustProxy(raw: string | undefined): boolean | number | string | string[] {
    const value = (raw ?? '').trim();
    if (!value || value.toLowerCase() === 'false') return false;
    // Never trust infinite proxy hops; map legacy `TRUST_PROXY=true` to single reverse-proxy hop (`1`).
    if (value.toLowerCase() === 'true') return 1;
    if (/^\d+$/.test(value)) return Number.parseInt(value, 10);
    if (!value.includes(',')) return value;
    const entries = value.split(',').map((entry) => entry.trim()).filter(Boolean);
    return entries.length > 0 ? entries : false;
}

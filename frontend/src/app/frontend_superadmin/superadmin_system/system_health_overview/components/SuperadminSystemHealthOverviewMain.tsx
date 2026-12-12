'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { fetchSystemHealthOverview } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';
import SuperadminSystemHealthOverviewHeaderStatus from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewHeaderStatus';
import SuperadminSystemHealthOverviewDashboardSections from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewDashboardSections';

export default function SuperadminSystemHealthOverviewMain() {
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(15);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [remoteHealth, setRemoteHealth] = useState<Record<string, unknown> | null>(null);
  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    void fetchSystemHealthOverview()
      .then((res) => {
        if (!active || !res || typeof res !== 'object' || Array.isArray(res)) return;
        if ('success' in res && !res.success) {
          if (!isFrontendDemoModeEnabled()) {
            toast.error(res.message || 'Failed to load system health overview', {
              id: 'superadmin:system_health:load-error',
            });
          }
          return;
        }
        const obj = res as unknown as Record<string, unknown>;
        const unwrapped =
          obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data) && !('telemetry' in obj)
            ? (obj.data as Record<string, unknown>)
            : obj;
        setRemoteHealth(unwrapped);
      })
      .catch((err) => {
        logger.error('SystemHealthOverviewFetchError', err);
        if (active && !isFrontendDemoModeEnabled()) {
          toast.error(err instanceof Error ? err.message : 'Failed to load system health overview', {
            id: 'superadmin:system_health:load-error',
          });
        }
      });
    return () => { active = false; };
  }, [refreshTrigger]);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setLastUpdated(new Date());
    setRefreshTrigger((prev) => prev + 1);
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      setIsRefreshing(false);
    }, 400);
  }, []);

  useEffect(() => {
    if (autoRefreshInterval <= 0) return;
    const interval = setInterval(() => {
      setLastUpdated(new Date());
      setRefreshTrigger((prev) => prev + 1);
    }, autoRefreshInterval * 1000);

    return () => clearInterval(interval);
  }, [autoRefreshInterval]);

  return (
    <div className="sa-page-animate pb-16 min-w-0 max-w-full">
      <SuperadminSystemHealthOverviewHeaderStatus
        onRefresh={handleRefresh}
        lastUpdated={lastUpdated}
        isRefreshing={isRefreshing}
        autoRefreshInterval={autoRefreshInterval}
        setAutoRefreshInterval={setAutoRefreshInterval}
      />
      <SuperadminSystemHealthOverviewDashboardSections refreshTrigger={refreshTrigger} remoteHealth={remoteHealth} />
    </div>
  );
}

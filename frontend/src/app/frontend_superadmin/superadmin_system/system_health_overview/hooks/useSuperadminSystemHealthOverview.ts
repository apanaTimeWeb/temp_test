'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { fetchSystemHealthOverview } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';

export function useSuperadminSystemHealthOverview() {
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(15);
  const [lastUpdated, setLastUpdated] = useState<Date>(() => new Date());
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [remoteHealth, setRemoteHealth] = useState<Record<string, unknown> | null>(null);
  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    void fetchSystemHealthOverview()
      .then((res) => {
        if (!active || !res || typeof res !== 'object' || Array.isArray(res)) return;
        if ('success' in res && !res.success) {
          const message = res.message || 'Failed to load system health overview';
          setError(message);
          toast.error(message, { id: 'superadmin:system_health:load-error' });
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
        if (!active) return;
        const message = err instanceof Error ? err.message : 'Failed to load system health overview';
        setError(message);
        toast.error(message, { id: 'superadmin:system_health:load-error' });
      })
      .finally(() => {
        if (active) setLoading(false);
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

  return {
    autoRefreshInterval,
    setAutoRefreshInterval,
    lastUpdated,
    refreshTrigger,
    isRefreshing,
    loading,
    error,
    remoteHealth,
    handleRefresh,
  };
}

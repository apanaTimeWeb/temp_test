'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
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
    void fetchSystemHealthOverview().then((res) => {
      const rawObj = extractSuperadminObject(res);
      const payloadObj =
        rawObj && !('telemetry' in rawObj) && rawObj.data && typeof rawObj.data === 'object' && !Array.isArray(rawObj.data)
          ? (rawObj.data as Record<string, unknown>)
          : rawObj;
      if (active && payloadObj) {
        setRemoteHealth(payloadObj);
      }
    }).catch(() => undefined);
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

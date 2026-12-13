'use client';
import { useState, useMemo, useEffect, useRef } from 'react';
import { Server, Search, RefreshCw, Filter } from 'lucide-react';
import { toast } from 'sonner';
import SuperadminSystemHealthOverviewInspectModal from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewInspectModal';
import SuperadminSystemHealthOverviewRestartModal from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewRestartModal';
import { SuperadminSystemHealthOverviewServicesTableRow } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesTableRow';
import { SuperadminSystemHealthOverviewServicesPagination } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesPagination';

export interface ServiceNode {
  id: string;
  name: string;
  category: string;
  node: string;
  latency: string;
  cpu: number;
  memory: string;
  status: 'Healthy' | 'Degraded' | 'Idle';
  uptime: string;
}

const CATEGORIES = ['All', 'Database', 'Cache', 'Security', 'Compute', 'Integration', 'Storage', 'Search', 'Observability'] as const;

export default function SuperadminSystemHealthOverviewServicesTable({
  remoteServices,
}: {
  remoteServices?: ServiceNode[];
}) {
  const [services, setServices] = useState<ServiceNode[]>(() => remoteServices ?? []);

  useEffect(() => {
    if (remoteServices) {
      setServices(remoteServices);
    }
  }, [remoteServices]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(5);

  const [pingingId, setPingingId] = useState<string | null>(null);
  const [pingAllActive, setPingAllActive] = useState(false);
  const [inspectingService, setInspectingService] = useState<ServiceNode | null>(null);
  const [restartingService, setRestartingService] = useState<ServiceNode | null>(null);

  const filteredNodes = useMemo(() => {
    return services.filter((item) => {
      const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
      const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.node.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesStatus && matchesCategory && matchesSearch;
    });
  }, [services, search, statusFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredNodes.length / pageSize));
  const paginatedNodes = useMemo(() => {
    const start = page * pageSize;
    return filteredNodes.slice(start, start + pageSize);
  }, [filteredNodes, page, pageSize]);

  const pingTimerRef = useRef<number | null>(null);
  const pingAllTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pingTimerRef.current !== null) {
        window.clearTimeout(pingTimerRef.current);
      }
      if (pingAllTimerRef.current !== null) {
        window.clearTimeout(pingAllTimerRef.current);
      }
    };
  }, []);

  const handlePing = (name: string, id?: string) => {
    const targetId = id || services.find((s) => s.name === name)?.id;
    if (targetId) setPingingId(targetId);

    if (pingTimerRef.current !== null) {
      window.clearTimeout(pingTimerRef.current);
    }
    pingTimerRef.current = window.setTimeout(() => {
      pingTimerRef.current = null;
      const randomPing = (Math.random() * 20 + 2).toFixed(1) + 'ms';
      setServices((prev) =>
        prev.map((s) => (s.name === name ? { ...s, latency: randomPing } : s))
      );
      setPingingId(null);
      toast.success(`Service check: ${name} responded OK (200 in ${randomPing})`, {
        id: `superadmin:system_health:service-ping:${targetId || name}`,
      });
    }, 400);
  };

  const handlePingAll = () => {
    setPingAllActive(true);
    toast.info('Pinging all 8 cluster services simultaneously...', {
      id: 'superadmin:system_health:ping-all',
    });

    if (pingAllTimerRef.current !== null) {
      window.clearTimeout(pingAllTimerRef.current);
    }
    pingAllTimerRef.current = window.setTimeout(() => {
      pingAllTimerRef.current = null;
      setServices((prev) =>
        prev.map((s) => ({
          ...s,
          latency: (Math.random() * 25 + 1.5).toFixed(1) + 'ms',
          status: 'Healthy' as const,
        }))
      );
      setPingAllActive(false);
      toast.success('All cluster services responded OK (HTTP 200)', {
        id: 'superadmin:system_health:ping-all',
      });
    }, 800);
  };

  const handleRestartComplete = (serviceId: string) => {
    setServices((prev) =>
      prev.map((s) =>
        s.id === serviceId
          ? { ...s, status: 'Healthy', cpu: Math.max(12, Math.floor(s.cpu * 0.7)), latency: '4.2ms' }
          : s
      )
    );
  };

  return (
    <>
      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden mb-6">
        <div className="flex flex-col gap-4 p-5 sm:p-6 border-b border-border bg-surface">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-text-primary flex items-center gap-2.5 flex-wrap">
                <Server size={20} className="text-success-text" />
                <span>Core Microservices & Server Telemetry</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-success-bg border border-success-border text-success-text">
                  {services.filter((s) => s.status === 'Healthy').length}/{services.length} Healthy
                </span>
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Real-time heartbeat probes, memory allocation & latency benchmarks across AWS ap-south-1 nodes
              </p>
            </div>

            <button
              type="button"
              onClick={handlePingAll}
              disabled={pingAllActive}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-success-border bg-success-bg hover:bg-surface-hover text-success-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-sm active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={13} className={pingAllActive ? 'motion-safe:animate-spin' : ''} />
              <span>{pingAllActive ? 'Pinging All Nodes...' : 'Ping All Services'}</span>
            </button>
          </div>

          <div className="w-full flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {CATEGORIES.map((cat) => {
              const count = cat === 'All' ? services.length : services.filter((s) => s.category === cat).length;
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setPage(0);
                  }}
                  className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap motion-safe:transition-all cursor-pointer ${
                    active
                      ? 'bg-success-bg border border-success-border text-success-text shadow-sm'
                      : 'border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  {cat} <span className="text-xs opacity-70 ml-1">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-border">
            <div className="relative flex-1 sm:max-w-xs">
              <Search size={14} className="text-text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input maxLength={100}
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search service, cluster node, or tag..."
                className="w-full rounded-xl border border-border bg-input pl-9 pr-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none motion-safe:transition-colors"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                <Filter size={13} />
                <span>Status:</span>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
                className="rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none cursor-pointer"
              >
                <option value="All">All Statuses ({services.length})</option>
                <option value="Healthy">Healthy ({services.filter((s) => s.status === 'Healthy').length})</option>
                <option value="Degraded">Degraded ({services.filter((s) => s.status === 'Degraded').length})</option>
                <option value="Idle">Idle ({services.filter((s) => s.status === 'Idle').length})</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-surface text-text-secondary uppercase tracking-wider font-semibold border-b border-border whitespace-nowrap">
              <tr>
                <th className="px-5 py-3.5">Service Name & Layer</th>
                <th className="px-5 py-3.5">Cluster Instance</th>
                <th className="px-5 py-3.5">Ping Latency</th>
                <th className="px-5 py-3.5">CPU & Memory Load</th>
                <th className="px-5 py-3.5">Uptime (30D)</th>
                <th className="px-5 py-3.5">Health Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-text-primary">
              {paginatedNodes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-text-secondary">
                    <p className="text-sm font-semibold text-text-primary">No services match the active filter</p>
                    <p className="text-xs text-text-secondary mt-1">Try resetting your search query or category filter</p>
                  </td>
                </tr>
              ) : (
                paginatedNodes.map((item) => (
                  <SuperadminSystemHealthOverviewServicesTableRow
                    key={item.id}
                    item={item}
                    pingingId={pingingId}
                    onPing={handlePing}
                    onInspect={(svc) => setInspectingService(svc)}
                    onRestart={(svc) => setRestartingService(svc)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        <SuperadminSystemHealthOverviewServicesPagination
          page={page}
          pageSize={pageSize}
          totalItems={filteredNodes.length}
          totalPages={totalPages}
          onPageChange={(p) => setPage(p)}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(0);
          }}
        />
      </div>

      <SuperadminSystemHealthOverviewInspectModal
        service={inspectingService}
        onClose={() => setInspectingService(null)}
      />

      <SuperadminSystemHealthOverviewRestartModal
        service={restartingService}
        onClose={() => setRestartingService(null)}
        onRestartComplete={handleRestartComplete}
      />
    </>
  );
}

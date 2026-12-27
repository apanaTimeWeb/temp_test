// RESPONSIBILITY: Build dynamic contiguous seat clusters strictly from live branch admin_seats options.

export interface SeatCluster {
  id: string;
  name: string;
  zone: string;
  seats: string[];
}

export interface LiveSeatOption {
  seatCode?: string;
  seat_code?: string;
  zoneLabel?: string | null;
  zone_label?: string | null;
  status?: string;
}

function resolveZoneName(seat: LiveSeatOption): string {
  const explicit = (seat.zoneLabel ?? seat.zone_label ?? '').trim();
  if (explicit) return explicit;
  const code = (seat.seatCode ?? seat.seat_code ?? '').trim();
  const prefixMatch = /^([A-Za-z]+)/.exec(code);
  return prefixMatch ? `Zone ${prefixMatch[1].toUpperCase()}` : 'General Zone';
}

/**
 * Groups live FREE branch seats into contiguous clusters by real zoneLabel (or seat code prefix).
 */
export function buildLiveSeatClusters(rawSeats: ReadonlyArray<LiveSeatOption> = []): SeatCluster[] {
  const freeSeats = rawSeats.filter((s) => !s.status || s.status === 'FREE');
  const grouped = new Map<string, string[]>();

  for (const seat of freeSeats) {
    const code = (seat.seatCode ?? seat.seat_code ?? '').trim();
    if (!code) continue;
    const zone = resolveZoneName(seat);
    const list = grouped.get(zone) ?? [];
    if (!list.includes(code)) list.push(code);
    grouped.set(zone, list);
  }

  return Array.from(grouped.entries()).map(([zone, seats]) => {
    const sorted = [...seats].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
    return {
      id: zone.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'general-zone',
      name: zone,
      zone,
      seats: sorted,
    };
  });
}

/**
 * Returns live seat clusters paired with suggested contiguous seats for the requested group size.
 */
export function getAdjacentSeatSuggestions(
  groupSize: number,
  clusters: ReadonlyArray<SeatCluster>,
): Array<{ cluster: SeatCluster; suggestedSeats: string[]; isExactOrSpill: boolean }> {
  const safeCount = Math.max(1, groupSize);
  return clusters.map((cluster) => ({
    cluster,
    suggestedSeats: cluster.seats.slice(0, Math.min(cluster.seats.length, safeCount)),
    isExactOrSpill: cluster.seats.length >= safeCount,
  }));
}

/**
 * Allocates contiguous adjacent seats from live clusters, spilling over cleanly if needed.
 */
export function autoAllocateAdjacentSeats(
  studentsCount: number,
  preferredClusterId: string | undefined,
  clusters: ReadonlyArray<SeatCluster>,
): string[] {
  if (clusters.length === 0 || studentsCount <= 0) return [];
  const chosenIndex = preferredClusterId ? clusters.findIndex((c) => c.id === preferredClusterId) : -1;
  const baseIndex = chosenIndex >= 0 ? chosenIndex : 0;

  const ordered: string[] = [];
  for (let offset = 0; offset < clusters.length; offset += 1) {
    const cluster = clusters[(baseIndex + offset) % clusters.length];
    for (const seat of cluster.seats) {
      if (!ordered.includes(seat)) ordered.push(seat);
    }
  }
  return ordered.slice(0, studentsCount);
}

/**
 * Helper to check if two seats are numerically adjacent.
 */
export function isAdjacentSeat(seatA: string, seatB: string): boolean {
  if (!seatA || !seatB || seatA === seatB) return false;
  const numA = parseInt(seatA.replace(/\D/g, ''), 10);
  const numB = parseInt(seatB.replace(/\D/g, ''), 10);
  if (Number.isNaN(numA) || Number.isNaN(numB)) return false;
  return Math.abs(numA - numB) === 1;
}

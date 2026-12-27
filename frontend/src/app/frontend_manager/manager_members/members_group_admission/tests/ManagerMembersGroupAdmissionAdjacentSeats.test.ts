import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  autoAllocateAdjacentSeats,
  buildLiveSeatClusters,
  getAdjacentSeatSuggestions,
  isAdjacentSeat,
} from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionAdjacentSeats';

const moduleRoot = [
  join(process.cwd(), 'src/app/frontend_manager/manager_members/members_group_admission'),
  join(process.cwd(), 'frontend/src/app/frontend_manager/manager_members/members_group_admission'),
].find(existsSync);

const readSource = (relativePath: string) => {
  if (!moduleRoot) throw new Error('Could not locate module root');
  return readFileSync(join(moduleRoot, relativePath), 'utf8');
};

describe('Manager Members Group Admission - Smart Adjacent Seat Allocation', () => {
  const sampleLiveSeats = [
    { seatCode: 'A-101', zoneLabel: 'North Wing', status: 'FREE' },
    { seatCode: 'A-102', zoneLabel: 'North Wing', status: 'FREE' },
    { seatCode: 'A-103', zoneLabel: 'North Wing', status: 'FREE' },
    { seatCode: 'B-201', zoneLabel: 'Quiet Hall', status: 'FREE' },
    { seatCode: 'B-202', zoneLabel: 'Quiet Hall', status: 'FREE' },
    { seatCode: 'B-203', zoneLabel: 'Quiet Hall', status: 'OCCUPIED' },
  ];

  it('builds dynamic seat clusters strictly from live FREE branch seats', () => {
    const clusters = buildLiveSeatClusters(sampleLiveSeats);
    expect(clusters.map((c) => c.name)).toEqual(['North Wing', 'Quiet Hall']);
    expect(clusters[0]?.seats).toEqual(['A-101', 'A-102', 'A-103']);
    expect(clusters[1]?.seats).toEqual(['B-201', 'B-202']);

    const suggestions = getAdjacentSeatSuggestions(3, clusters);
    expect(suggestions[0]?.suggestedSeats).toEqual(['A-101', 'A-102', 'A-103']);
    expect(suggestions[0]?.isExactOrSpill).toBe(true);
    expect(suggestions[1]?.suggestedSeats).toEqual(['B-201', 'B-202']);
    expect(suggestions[1]?.isExactOrSpill).toBe(false);
  });

  it('allocates contiguous adjacent seats from live clusters with clean spillover', () => {
    const clusters = buildLiveSeatClusters(sampleLiveSeats);
    expect(autoAllocateAdjacentSeats(2, 'north-wing', clusters)).toEqual(['A-101', 'A-102']);
    expect(autoAllocateAdjacentSeats(3, 'quiet-hall', clusters)).toEqual(['B-201', 'B-202', 'A-101']);
    expect(autoAllocateAdjacentSeats(2, 'north-wing', [])).toEqual([]);
  });

  it('correctly detects adjacent desk pairings', () => {
    expect(isAdjacentSeat('S-01', 'S-02')).toBe(true);
    expect(isAdjacentSeat('S-02', 'S-03')).toBe(true);
    expect(isAdjacentSeat('S-01', 'S-03')).toBe(false);
    expect(isAdjacentSeat('S-05', 'S-12')).toBe(false);
    expect(isAdjacentSeat('S-01', 'S-01')).toBe(false);
  });

  it('renders smart adjacent seat allocation panel with live clusters in Manual Modal', () => {
    const modalSource =
      readSource('components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal.tsx') +
      readSource('components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionAdjacentClusterPanel.tsx');
    expect(modalSource).toContain('Smart Adjacent Seat Allocation');
    expect(modalSource).toContain('1-Click Auto Assign Adjacent Seats');
    expect(modalSource).toContain('buildLiveSeatClusters');
    expect(modalSource).toContain('Assigned Desks:');
  });

  it('renders assigned seat selection without hardcoded fake seat lists in Card View and Table View', () => {
    const cardSource = readSource('components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionCardView.tsx');
    expect(cardSource).toContain('Assigned Seat *');
    expect(cardSource).toContain('Adjacent Pair');
    expect(cardSource).not.toContain('ALL_SEAT_OPTIONS');

    const tableSource = readSource('components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionTableView.tsx');
    expect(tableSource).toContain('Assigned Seat');
    expect(tableSource).not.toContain('ALL_SEAT_OPTIONS');
  });

  it('uses live PostgreSQL free seats during bulk CSV upload preview (no fake S-01 fallback)', () => {
    const bulkSource = readSource('components/manager_members_group_admission_dialogs/ManagerMembersGroupAdmissionBulkModal.tsx');
    expect(bulkSource).toContain('liveFreeSeats');
    expect(bulkSource).toContain('parseManagerGroupAdmissionCsv');
    expect(bulkSource).toContain('MAX_CSV_BYTES');
    expect(bulkSource).toContain('Assigned Adjacent Seat');
    expect(bulkSource).toContain('Auto-assign');
  });
});

'use client';

import type { IdCardSide } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorComponentTypes';
import { CreditCard, RotateCw } from 'lucide-react';

interface ManagerMembersIdCardGeneratorSideToggleProps {
  currentSide: IdCardSide;
  onSelect: (side: IdCardSide) => void;
}

export function ManagerMembersIdCardGeneratorSideToggle({
  currentSide,
  onSelect,
}: ManagerMembersIdCardGeneratorSideToggleProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl bg-surface border border-border mb-3 no-print w-full sm:w-auto">
      <button
        type="button"
        onClick={() => onSelect('front')}
        data-testid="id-card-side-front-btn"
        className={`flex-1 sm:flex-none justify-center px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer flex items-center gap-1.5 ${
          currentSide === 'front' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-secondary hover:text-foreground'
        }`}
      >
        <CreditCard size={13} />
        <span>Front Side</span>
      </button>
      <button
        type="button"
        onClick={() => onSelect('back')}
        data-testid="id-card-side-back-btn"
        className={`flex-1 sm:flex-none justify-center px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer flex items-center gap-1.5 ${
          currentSide === 'back' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-secondary hover:text-foreground'
        }`}
      >
        <RotateCw size={13} />
        <span>Back Side</span>
      </button>
      <button
        type="button"
        onClick={() => onSelect('both')}
        data-testid="id-card-side-both-btn"
        className={`flex-1 sm:flex-none justify-center px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer flex items-center gap-1.5 ${
          currentSide === 'both' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-secondary hover:text-foreground'
        }`}
      >
        <span>Both Sides</span>
      </button>
    </div>
  );
}

'use client';
import type { FC } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { SUPERADMIN_SETTINGS_BRANDING_THEME_PRESETS } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/constants/SuperadminSettingsBrandingStaticConstants';

export const THEME_PRESETS = SUPERADMIN_SETTINGS_BRANDING_THEME_PRESETS;

interface SuperadminSettingsBrandingThemePresetsProps {
  activePrimary?: string;
  onSelectPreset: (primary: string, accent: string) => void;
}

export const SuperadminSettingsBrandingThemePresets: FC<SuperadminSettingsBrandingThemePresetsProps> = ({
  activePrimary,
  onSelectPreset,
}) => (
  <div className="space-y-2.5 pt-3 border-t border-border">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
        <SlidersHorizontal size={13} className="text-purple-text" />
        Curated Color Themes
      </span>
      <span className="text-xs text-text-secondary font-medium">1-Click Apply</span>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {THEME_PRESETS.map((preset) => {
        const isActive = activePrimary?.toLowerCase() === preset.primary.toLowerCase();
        return (
          <button
            key={preset.name}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectPreset(preset.primary, preset.accent)}
            className={`min-h-11 px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 motion-safe:transition-all cursor-pointer ${
              isActive
                ? 'border-border-focus bg-purple-bg text-purple-text shadow-sm font-bold'
                : 'border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover hover:border-border-focus'
            }`}
          >
            <span className={`h-2.5 w-2.5 rounded-full ${preset.dot} shrink-0 shadow-xs`} />
            <span className="truncate">{preset.name}</span>
          </button>
        );
      })}
    </div>
  </div>
);

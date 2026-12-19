'use client';
// RESPONSIBILITY: Category filter pills and search input toolbar for WhatsApp templates.

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminCommunicationWhatsappTemplatesFilterBarProps {
  categories: readonly string[];
  totalCount: number;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function AdminCommunicationWhatsappTemplatesFilterBar({
  categories,
  totalCount,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
}: AdminCommunicationWhatsappTemplatesFilterBarProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-md space-y-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', ...categories] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={selectedCategory === cat}
              onClick={() => onSelectCategory(cat)}
              className={`min-h-11 rounded-xl px-3 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all ${
                selectedCategory === cat
                  ? 'bg-success-bg border border-success text-success-text'
                  : 'bg-surface border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              {cat === 'ALL' ? t('WHATSAPP_ALL_CATEGORIES', { count: totalCount }) : cat}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input
            maxLength={100}
            type="text"
            placeholder={t('WHATSAPP_SEARCH_TEMPLATES_PLACEHOLDER')}
            aria-label={t('WHATSAPP_SEARCH_TEMPLATES_ARIA')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-border-input bg-input pl-8 pr-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
      </div>
    </div>
  );
}

export default AdminCommunicationWhatsappTemplatesFilterBar;

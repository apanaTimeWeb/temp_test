'use client';
// RESPONSIBILITY: Pagination controls for the WhatsApp templates card grid.

import { useTranslations } from 'next-intl';

interface AdminCommunicationWhatsappTemplatesPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}

export function AdminCommunicationWhatsappTemplatesPagination({
  page,
  totalPages,
  onPageChange,
}: AdminCommunicationWhatsappTemplatesPaginationProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');

  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
      <span className="text-xs text-text-secondary">{t('WHATSAPP_PAGE_INFO', { page, totalPages })}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="min-h-11 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {t('WHATSAPP_PREV_PAGE')}
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="min-h-11 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {t('WHATSAPP_NEXT_PAGE')}
        </button>
      </div>
    </div>
  );
}

export default AdminCommunicationWhatsappTemplatesPagination;

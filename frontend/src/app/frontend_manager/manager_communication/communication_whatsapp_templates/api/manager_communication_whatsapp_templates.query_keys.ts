export interface ManagerWhatsappTemplatesKeyFilters {
  category?: string;
  search?: string;
}

export const MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS = {
  all: ['manager', 'communication', 'whatsapp_templates'] as const,
  list: (libraryId: string | undefined, filters?: ManagerWhatsappTemplatesKeyFilters) =>
    ['manager', 'communication', 'whatsapp_templates', 'list', libraryId ?? 'active', filters ?? {}] as const,
  preview: (libraryId: string | undefined, id: string) =>
    ['manager', 'communication', 'whatsapp_templates', 'preview', libraryId ?? 'active', id] as const,
} as const;

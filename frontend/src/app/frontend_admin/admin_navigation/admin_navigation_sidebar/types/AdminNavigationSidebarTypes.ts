import type { LucideIcon } from 'lucide-react';

export type AdminNavItem =
  | { group: string; groupKey?: string }
  | { href: string; icon: LucideIcon; label: string; labelKey?: string };

export interface AdminNavigationSubItem {
  href: string;
  icon: LucideIcon;
  label: string;
  labelKey: string;
}

export interface AdminNavigationGroup {
  id: string;
  primaryHref: string;
  labelKey: string;
  label: string;
  icon: LucideIcon;
  submodules: AdminNavigationSubItem[];
}

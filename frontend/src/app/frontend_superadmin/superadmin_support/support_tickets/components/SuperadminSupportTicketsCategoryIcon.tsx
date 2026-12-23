'use client';

import React from 'react';
import {
  Building2,
  CreditCard,
  TrendingUp,
  Key,
  Database,
  Tag,
  Bug,
  ShieldAlert,
  HelpCircle,
  Wrench,
} from 'lucide-react';

export function SuperadminSupportTicketsCategoryIcon({ category }: { category: string }) {
  switch (category) {
    case 'Technical issue': return <Wrench size={13} className="text-info-text" />;
    case 'Billing issue':
    case 'Billing': return <CreditCard size={13} className="text-success-text" />;
    case 'Branch creation request': return <Building2 size={13} className="text-primary-text" />;
    case 'Plan upgrade request': return <TrendingUp size={13} className="text-primary-text" />;
    case 'Account access issue':
    case 'Account': return <Key size={13} className="text-warning-text" />;
    case 'Data correction request': return <Database size={13} className="text-danger-text" />;
    case 'Feature request': return <Tag size={13} className="text-info-text" />;
    case 'Bug report':
    case 'Bug': return <Bug size={13} className="text-danger-text" />;
    case 'Security complaint': return <ShieldAlert size={13} className="text-danger-text" />;
    case 'Other': return <HelpCircle size={13} className="text-text-secondary" />;
    default: return <HelpCircle size={13} className="text-primary-text" />;
  }
}

import type { ReactNode } from 'react';

export default function AdminFinanceSecurityDepositsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen min-w-0 bg-page text-text-primary">
      {children}
    </div>
  );
}

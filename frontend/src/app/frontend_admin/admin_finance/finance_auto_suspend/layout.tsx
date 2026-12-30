import type { ReactNode } from 'react';

export default function AdminFinanceAutoSuspendLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen min-w-0 bg-page text-text-primary">
      {children}
    </div>
  );
}

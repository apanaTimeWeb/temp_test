import type { ReactNode } from 'react';
export default function AdminFinanceSubmoduleLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0">
      {children}
    </div>
  );
}

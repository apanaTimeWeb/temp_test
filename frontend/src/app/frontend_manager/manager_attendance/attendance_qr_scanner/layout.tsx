import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'QR Scanner | Library OS',
  description: 'High-speed contactless QR code check-in kiosk for library entry and exit',
};

export default function EngagementModuleLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-page text-text-primary">{children}</div>;
}

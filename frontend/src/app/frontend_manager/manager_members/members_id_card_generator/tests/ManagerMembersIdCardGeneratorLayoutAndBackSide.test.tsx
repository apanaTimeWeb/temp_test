import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import React from 'react';
import { describe, expect, it } from 'vitest';
import ManagerMembersIdCardGeneratorStudentIdCard from '@/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCard';
import { ManagerMembersIdCardGeneratorStudentIdCardBack } from '@/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCardBack';
import { ManagerMembersIdCardGeneratorStudentIdCardFullYearBack } from '@/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCardFullYearBack';
import messagesEn from '@/app/frontend_manager/manager_members/members_id_card_generator/locales/manager_members_id_card_generator_domain_en.json';
import type { IdCardData } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorComponentTypes';

const mockCardData: IdCardData = {
  name: 'Rahul Sharma',
  smartId: 'LIB-2026-0042',
  phone: '9876543210',
  shift: 'Morning',
  seat: 'A-12',
  locker: 'L-05',
  plan: 'Monthly',
  status: 'Active',
  joinDate: '01 Oct 2026',
  expiryDate: '30 Nov 2026',
  brandName: 'Apex Reading Room',
  branch: 'North Campus Branch',
  college: 'Delhi University',
  qrPayload: 'idc1.sample_payload_one.sig_one',
  wifiSsid: 'Apex_North_5G',
  wifiPassword: 'LiveSecretPass!2026',
  emergencyPhone: '+91 90000 11111',
  helpdeskPhone: '+91 90000 22222',
  rules: [
    'Maintain strict silence inside reading halls.',
    'ID card is mandatory for gate entry.',
    'Keep mobile phones in silent mode.',
    'Outside food is strictly prohibited.',
  ],
};

function renderWithIntl(component: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={messagesEn}>
      {component}
    </NextIntlClientProvider>
  );
}

describe('ID Card Back Side Component', () => {
  it('renders live branding, rules, gated Wi-Fi QR without plaintext password leak, and contacts', () => {
    const { container } = renderWithIntl(<ManagerMembersIdCardGeneratorStudentIdCardBack data={mockCardData} />);

    expect(screen.getAllByText(/Apex Reading Room/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/North Campus Branch/i)).toBeInTheDocument();
    expect(screen.getByText(/RULES & CONTACTS/i)).toBeInTheDocument();

    expect(screen.getByText(/General Library Rules & Code of Conduct/i)).toBeInTheDocument();
    expect(screen.getByText(/Maintain strict silence inside reading halls/i)).toBeInTheDocument();

    // Wi-Fi QR rendered with neutral aria-label and ZERO plaintext password in DOM
    const wifiQr = screen.getByTestId('id-card-wifi-qr-svg');
    expect(wifiQr).toBeInTheDocument();
    expect(wifiQr.getAttribute('aria-label')).toBe('Wi-Fi Access QR code');
    expect(container.textContent).not.toContain('LiveSecretPass!2026');
    expect(container.innerHTML).not.toContain('LiveSecretPass!2026');
    expect(container.textContent).not.toContain('STUDY LIB OS');
    expect(container.textContent).not.toContain('Study@Silent2026');

    expect(screen.getByText('+91 90000 22222')).toBeInTheDocument();
    expect(screen.getByText('+91 90000 11111')).toBeInTheDocument();
    expect(screen.getByText(/#LIB-2026-0042/i)).toBeInTheDocument();
  });

  it('disables Wi-Fi QR for Blocked members and strips fake defaults on premium back templates', () => {
    const blockedData: IdCardData = {
      ...mockCardData,
      status: 'Blocked',
      wifiSsid: undefined,
      wifiPassword: undefined,
      helpdeskPhone: undefined,
      emergencyPhone: undefined,
    };
    const { container } = renderWithIntl(<ManagerMembersIdCardGeneratorStudentIdCardFullYearBack data={blockedData} />);
    expect(screen.queryByTestId('id-card-wifi-qr-svg')).not.toBeInTheDocument();
    expect(screen.getByTestId('id-card-wifi-disabled')).toHaveTextContent('Wi-Fi Disabled');
    expect(container.textContent).not.toContain('R. Sharma');
    expect(container.textContent).not.toContain('help@lib.os');
    expect(container.textContent).not.toContain('BATCH-24-Q4');
    expect(container.textContent).not.toContain('STUDY LIB OS');
    expect(container.textContent).not.toContain('© 2024');
  });
});

describe('Student ID Card View & Side Flipper', () => {
  it('renders front side with distinct real QR SVGs for different signed payloads', () => {
    const first = renderWithIntl(<ManagerMembersIdCardGeneratorStudentIdCard data={mockCardData} side="front" />);
    const pathOne = first.getByTestId('id-card-qr-svg').querySelector('path')?.getAttribute('d');
    expect(pathOne && pathOne.length > 50).toBe(true);
    first.unmount();

    const second = renderWithIntl(
      <ManagerMembersIdCardGeneratorStudentIdCard
        data={{ ...mockCardData, qrPayload: 'idc1.different_payload_two.sig_two' }}
        side="front"
      />
    );
    const pathTwo = second.getByTestId('id-card-qr-svg').querySelector('path')?.getAttribute('d');
    expect(pathTwo && pathTwo.length > 50).toBe(true);
    expect(pathTwo).not.toEqual(pathOne);
  });

  it('renders Blocked badge instead of Verified Active when status is Blocked', () => {
    renderWithIntl(<ManagerMembersIdCardGeneratorStudentIdCard data={{ ...mockCardData, status: 'Blocked' }} side="front" />);
    expect(screen.getByText('Blocked')).toBeInTheDocument();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.queryByText('Verified Active')).not.toBeInTheDocument();
  });

  it('renders back side when side="back" is selected', () => {
    renderWithIntl(<ManagerMembersIdCardGeneratorStudentIdCard data={mockCardData} side="back" />);
    expect(screen.getByTestId('student-id-card-back')).toBeInTheDocument();
    expect(screen.queryByTestId('student-id-card-front')).not.toBeInTheDocument();
    expect(screen.getByText(/General Library Rules & Code of Conduct/i)).toBeInTheDocument();
    expect(screen.getByTestId('id-card-wifi-qr-svg')).toBeInTheDocument();
  });

  it('renders both sides simultaneously when side="both" is chosen for duplex preview', () => {
    renderWithIntl(<ManagerMembersIdCardGeneratorStudentIdCard data={mockCardData} side="both" />);
    expect(screen.getByTestId('student-id-card-front')).toBeInTheDocument();
    expect(screen.getByTestId('student-id-card-back')).toBeInTheDocument();
    expect(screen.getByText('Rahul Sharma')).toBeInTheDocument();
    expect(screen.getByText(/Study Wi-Fi/i)).toBeInTheDocument();
  });

  it('allows interactive side switching via UI buttons', () => {
    renderWithIntl(<ManagerMembersIdCardGeneratorStudentIdCard data={mockCardData} />);
    expect(screen.getByTestId('student-id-card-front')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('id-card-side-back-btn'));
    expect(screen.getByTestId('student-id-card-back')).toBeInTheDocument();
    expect(screen.queryByTestId('student-id-card-front')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('id-card-side-both-btn'));
    expect(screen.getByTestId('student-id-card-front')).toBeInTheDocument();
    expect(screen.getByTestId('student-id-card-back')).toBeInTheDocument();
  });
});

describe('Print Stylesheet and Layout Integrity', () => {
  const cssPath = [
    join(process.cwd(), 'src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_styles/ManagerMembersIdCardGeneratorManager_id_card_generator.css'),
    join(process.cwd(), 'frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_styles/ManagerMembersIdCardGeneratorManager_id_card_generator.css'),
  ].find(existsSync);

  const clientPath = [
    join(process.cwd(), 'src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorIdCardClient.tsx'),
    join(process.cwd(), 'frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorIdCardClient.tsx'),
  ].find(existsSync);

  it('contains dedicated print media rules hiding dialogs and forcing light print paper', () => {
    expect(cssPath).toBeDefined();
    const cssContent = readFileSync(cssPath!, 'utf8');

    expect(cssContent).toContain('.print-mode-pvc_single');
    expect(cssContent).toContain('85.6mm');
    expect(cssContent).toContain('53.98mm');
    expect(cssContent).toContain('page-break-after: always');
    expect(cssContent).toContain('.print-mode-a4_sheet_8');
    expect(cssContent).toContain('.print-mode-a4_sheet_10');
    expect(cssContent).toContain('210mm');
    expect(cssContent).toContain('.mgr-a4-sheet-grid');
    expect(cssContent).toContain('.mgr-a4-print-cell');
    expect(cssContent).toContain('border: 1px dashed');
    expect(cssContent).toContain('-webkit-print-color-adjust: exact');
    expect(cssContent).toContain('print-color-adjust: exact');
    expect(cssContent).toContain('[role="dialog"]');
    expect(cssContent).not.toContain('background: var(--color-text-primary) !important;');
  });

  it('verifies client orchestrator retains WhatsApp, Print, and duplex PVC print output', () => {
    expect(clientPath).toBeDefined();
    const clientContent = readFileSync(clientPath!, 'utf8');

    expect(clientContent).toContain('print-mode-pvc_single');
    expect(clientContent).toContain('print-duplex');
    expect(clientContent).toContain('manager-students-id-card-whatsapp-share');
    expect(clientContent).toContain('manager-students-id-card-print');
    expect(clientContent).toContain('manager-id-card-bulk-whatsapp-btn');
    expect(clientContent).toContain('manager-id-card-shift-filter');
    expect(clientContent).toContain('manager-id-card-status-filter');
  });

  it('verifies strict CR-80 physical dimensions (85.60 mm × 53.98 mm) and studio workbench integration', () => {
    expect(cssPath).toBeDefined();
    const cssContent = readFileSync(cssPath!, 'utf8');
    expect(cssContent).toContain('85.60mm');
    expect(cssContent).toContain('53.98mm');
    expect(cssContent).toContain('3.18mm');
    expect(cssContent).toContain('grid-template-columns: 360px 1fr');

    expect(clientPath).toBeDefined();
    const clientContent = readFileSync(clientPath!, 'utf8');
    expect(clientContent).toContain('85.60 mm × 53.98 mm');
  });
});

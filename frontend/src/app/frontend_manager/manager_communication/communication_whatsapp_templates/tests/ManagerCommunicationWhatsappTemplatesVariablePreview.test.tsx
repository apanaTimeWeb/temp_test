import '@testing-library/jest-dom/vitest';
import {
  analyzeVariables,
  ManagerCommunicationWhatsappTemplatesVariablePreview,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesVariablePreview';
import { ManagerCommunicationWhatsappTemplatesHarness } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/tests/harness/ManagerCommunicationWhatsappTemplatesHarness';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('ManagerCommunicationWhatsappTemplatesVariablePreview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (typeof navigator !== 'undefined') {
      Object.assign(navigator, {
        clipboard: {
          writeText: vi.fn().mockResolvedValue(undefined),
        },
      });
    }
  });

  describe('analyzeVariables helper', () => {
    it('identifies valid standard tokens', () => {
      const result = analyzeVariables('Hello {name}, fee {amount} due on {duedate}. Seat: {seat}.');
      expect(result.isAllValid).toBe(true);
      expect(result.validTokens).toEqual(expect.arrayContaining(['{name}', '{amount}', '{duedate}', '{seat}']));
      expect(result.aliasTokens).toHaveLength(0);
      expect(result.unknownTokens).toHaveLength(0);
    });

    it('identifies non-standard aliases and suggests canonical replacements', () => {
      const result = analyzeVariables('Hi {student_name}, please pay {fee} before {due_date}.');
      expect(result.isAllValid).toBe(false);
      expect(result.aliasTokens).toEqual([
        { token: '{student_name}', suggested: '{name}' },
        { token: '{fee}', suggested: '{amount}' },
        { token: '{due_date}', suggested: '{duedate}' },
      ]);
    });

    it('identifies unrecognized variables and flags double-brace syntax drift for canonicalization', () => {
      const result = analyzeVariables('Welcome {name}, coupon {coupon_xyz}, double {{name}}.');
      expect(result.isAllValid).toBe(false);
      expect(result.unknownTokens).toEqual(['{coupon_xyz}']);
      expect(result.aliasTokens).toEqual([{ token: '{{name}}', suggested: '{name}' }]);
    });
  });

  describe('UI Component Rendering & Profile Switching', () => {
    const sampleBody = 'Dear {name}, fee {amount} due on {duedate}. Assigned seat: {seat}.';

    it('renders default profile data in English', () => {
      render(
        <ManagerCommunicationWhatsappTemplatesHarness locale="en">
          <ManagerCommunicationWhatsappTemplatesVariablePreview body={sampleBody} />
        </ManagerCommunicationWhatsappTemplatesHarness>,
      );

      expect(screen.getByText(/Live Student Variable Preview/i)).toBeInTheDocument();
      expect(screen.getByText(/Variables OK/i)).toBeInTheDocument();
      expect(screen.getByText(/Dear Sample Student A, fee ₹1,000 due on DD-MMM-YYYY/i)).toBeInTheDocument();
    });

    it('renders Hindi translations when locale is hi', () => {
      render(
        <ManagerCommunicationWhatsappTemplatesHarness locale="hi">
          <ManagerCommunicationWhatsappTemplatesVariablePreview body={sampleBody} />
        </ManagerCommunicationWhatsappTemplatesHarness>,
      );

      expect(screen.getByText(/लाइव छात्र वेरिएबल पूर्वावलोकन/)).toBeInTheDocument();
      expect(screen.getByText(/वेरिएबल ठीक हैं/)).toBeInTheDocument();
    });

    it('switches profiles and updates custom student values live', () => {
      render(
        <ManagerCommunicationWhatsappTemplatesHarness>
          <ManagerCommunicationWhatsappTemplatesVariablePreview body={sampleBody} />
        </ManagerCommunicationWhatsappTemplatesHarness>,
      );

      fireEvent.click(screen.getByRole('button', { name: /Sample Student B/i }));
      expect(screen.getByText(/Dear Sample Student B, fee ₹1,500 due on DD-MMM-YYYY/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Custom Student Data/i }));
      fireEvent.change(screen.getByLabelText(/Member Name/i), { target: { value: 'Aarav Gupta' } });
      fireEvent.change(screen.getByLabelText(/Amount/i), { target: { value: '₹3,500' } });
      expect(screen.getByText(/Dear Aarav Gupta, fee ₹3,500/i)).toBeInTheDocument();
    });

    it('displays alias alert, auto-fixes tokens, warns unknown variables, toggles highlight, and copies', async () => {
      const onUpdateBody = vi.fn();
      const { rerender } = render(
        <ManagerCommunicationWhatsappTemplatesHarness>
          <ManagerCommunicationWhatsappTemplatesVariablePreview
            body="Hello {student_name}, your fee is {fee}."
            onUpdateBody={onUpdateBody}
          />
        </ManagerCommunicationWhatsappTemplatesHarness>,
      );

      expect(screen.getByText(/Non-standard variable token detected/i)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Auto-Fix All Aliases/i }));
      expect(onUpdateBody).toHaveBeenCalledWith('Hello {name}, your fee is {amount}.');

      rerender(
        <ManagerCommunicationWhatsappTemplatesHarness>
          <ManagerCommunicationWhatsappTemplatesVariablePreview body="Notice {name}: {random_code}" />
        </ManagerCommunicationWhatsappTemplatesHarness>,
      );
      expect(screen.getByText(/Unknown Variable/i)).toBeInTheDocument();
      expect(screen.getByText(/Unrecognized variables detected: {random_code}/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Highlight Variables/i }));
      expect(screen.getByRole('button', { name: /Realistic View/i })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Copy/i }));
      await waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(1);
      });
    });
  });
});

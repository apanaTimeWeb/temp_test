import {
  maskManagerWhatsappLogsPhone,
  resolveWhatsappLogsErrorMessage,
  WhatsappLogsRequestError,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/utils/ManagerCommunicationWhatsappLogsUtilities';
import { describe,expect,it } from 'vitest';

describe('maskManagerWhatsappLogsPhone', () => {
  it('masks raw phone values without exposing middle digits', () => {
    expect(maskManagerWhatsappLogsPhone('9876543210')).toBe('98••••10');
  });
  it('preserves the visible prefix and suffix of already-masked sample values', () => {
    expect(maskManagerWhatsappLogsPhone('98****2310')).toBe('98••••2310');
    expect(maskManagerWhatsappLogsPhone('+91 98****2310')).toBe('98••••2310');
  });
  it('uses a safe fallback for empty or unusable input', () => {
    expect(maskManagerWhatsappLogsPhone('')).toBe('—');
    expect(maskManagerWhatsappLogsPhone('123')).toBe('••••');
  });
  it('surfaces safe 4xx backend messages while blocking 5xx SQL leaks', () => {
    const tErrors = (k: string) => `ERR:${k}`;
    expect(
      resolveWhatsappLogsErrorMessage(
        new WhatsappLogsRequestError(403, 'MANAGER.WA_LOGS.FORBIDDEN', 'Branch does not belong to this library'),
        tErrors,
        'LOAD_FAILED',
      ),
    ).toBe('Branch does not belong to this library');
    expect(
      resolveWhatsappLogsErrorMessage(
        new WhatsappLogsRequestError(500, 'MANAGER.WA_LOGS.TRANSACTION_FAILED', 'SELECT * FROM admin_whatsapp_logs'),
        tErrors,
        'LOAD_FAILED',
      ),
    ).toBe('ERR:SERVER_ERROR');
  });
});

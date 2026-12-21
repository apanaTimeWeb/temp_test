import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PublicAuthPasswordRecoveryPage from '@/app/frontend_public_auth/auth_password_recovery/components/PublicAuthPasswordRecoveryPage';
import PublicAuthPasswordRecoveryErrorBoundary from '@/app/frontend_public_auth/auth_password_recovery/components/PublicAuthPasswordRecoveryErrorBoundary';
import enMessages from '@/app/frontend_public_auth/auth_password_recovery/locales/public_auth_en.json';
import hiMessages from '@/app/frontend_public_auth/auth_password_recovery/locales/public_auth_hi.json';
import { requirePublicAuthPasswordRecoveryEndpointPath } from '@/app/frontend_public_auth/auth_password_recovery/utils/public_auth_password_recovery.utils';

const VALID_UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';
const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  getKey: vi.fn(async () => VALID_UUID_V4),
  clearKey: vi.fn(),
  push: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, replace: vi.fn() }) }));
vi.mock('@/app/frontend_public_auth/auth_password_recovery/hooks/usePublicAuthPasswordRecoveryMutation', () => ({
  usePublicAuthPasswordRecoveryMutation: () => ({ mutateAsync: mocks.mutateAsync, isPending: false }),
  extractPublicAuthPasswordRecoveryValidationErrors: () => [],
  resolvePublicAuthPasswordRecoveryErrorMessage: () => 'Request could not be completed',
}));
vi.mock('@/app/frontend_public_auth/auth_password_recovery/hooks/usePublicAuthPasswordRecoveryIdempotencyKey', () => ({
  usePublicAuthPasswordRecoveryIdempotencyKey: () => ({ getKey: mocks.getKey, clearKey: mocks.clearKey }),
}));

function renderWithLocale(locale: 'en' | 'hi' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
      <PublicAuthPasswordRecoveryPage />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.mutateAsync.mockReset();
  mocks.mutateAsync.mockResolvedValue({ success: true, message: 'Accepted', data: null });
});

afterEach(() => vi.unstubAllEnvs());

describe('PublicAuthPasswordRecoveryPage', () => {
  it('fails closed for absolute or query-bearing recovery endpoint values', () => {
    expect(requirePublicAuthPasswordRecoveryEndpointPath('/api/auth/forgot-password')).toBe('/api/auth/forgot-password');
    expect(() => requirePublicAuthPasswordRecoveryEndpointPath('https://example.invalid/recovery')).toThrow();
    expect(() => requirePublicAuthPasswordRecoveryEndpointPath('/api/auth/forgot-password?identity=private')).toThrow();
  });

  it('never renders mock demo-fill controls in the production recovery form', () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('NEXT_PUBLIC_AUTH_DEMO_FILL_ENABLED', 'true');
    renderWithLocale('en');
    expect(screen.queryByTestId('auth-forgot-demo-fill')).not.toBeInTheDocument();
  });

  it('renders localized copy cleanly in both English and Hindi with zero missing keys', () => {
    const { unmount } = renderWithLocale('en');
    expect(screen.getByText('Library OS')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Forgot password?' })).toBeInTheDocument();
    expect(screen.queryByText(/MISSING_MESSAGE/)).not.toBeInTheDocument();
    unmount();

    renderWithLocale('hi');
    expect(screen.getByText('लाइब्रेरी OS')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'पासवर्ड भूल गए?' })).toBeInTheDocument();
    expect(screen.queryByText(/MISSING_MESSAGE/)).not.toBeInTheDocument();
  });

  it('enforces validation, focuses identity input, and guards dirty navigation with Escape focus restore', async () => {
    renderWithLocale('en');
    fireEvent.click(screen.getByTestId('auth-forgot-submit'));
    expect(await screen.findByTestId('auth-forgot-identity-validation-error')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('auth-forgot-identity-input')).toHaveFocus());
    expect(mocks.mutateAsync).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.change(screen.getByTestId('auth-forgot-identity-input'), { target: { value: 'person@example.invalid' } });
    });
    const backLink = screen.getByTestId('auth-forgot-back-to-login-link');
    fireEvent.click(backLink);
    expect(await screen.findByTestId('auth-forgot-leave-dialog')).toBeInTheDocument();

    const cancelBtn = screen.getByTestId('auth-forgot-leave-cancel');
    const confirmBtn = screen.getByTestId('auth-forgot-leave-confirm');
    expect(cancelBtn).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(confirmBtn).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(cancelBtn).toHaveFocus();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('auth-forgot-leave-dialog')).not.toBeInTheDocument();
    expect(backLink).toHaveFocus();

    fireEvent.click(backLink);
    fireEvent.click(screen.getByTestId('auth-forgot-leave-confirm'));
    expect(mocks.push).toHaveBeenCalledWith('/auth/login');
  });

  it('requires the identity field and mirrors backend DTO maxLength 255', () => {
    renderWithLocale('en');
    const identity = screen.getByTestId('auth-forgot-identity-input');
    expect(identity).toBeRequired();
    expect(identity).toHaveAttribute('maxLength', '255');
  });

  it('submits only identity and shows enumeration-safe accepted state after successful response', async () => {
    renderWithLocale('en');
    fireEvent.change(screen.getByTestId('auth-forgot-identity-input'), { target: { value: 'person@example.invalid' } });
    fireEvent.click(screen.getByTestId('auth-forgot-submit'));
    await waitFor(() => expect(screen.getByTestId('auth-forgot-accepted-state')).toBeInTheDocument());
    expect(mocks.mutateAsync).toHaveBeenCalledWith({
      payload: { identity: 'person@example.invalid' },
      idempotencyKey: VALID_UUID_V4,
    });
    expect(screen.getByTestId('auth-forgot-accepted-state')).not.toHaveTextContent(/code sent|email sent|phone sent/i);
  });

  it('keeps the entered identity and permits retry after a rejected request', async () => {
    mocks.mutateAsync.mockRejectedValueOnce(new Error('synthetic failure'));
    renderWithLocale('en');
    const identity = screen.getByTestId('auth-forgot-identity-input');
    fireEvent.change(identity, { target: { value: 'person@example.invalid' } });
    fireEvent.click(screen.getByTestId('auth-forgot-submit'));
    await waitFor(() => expect(screen.getByTestId('auth-forgot-server-error-state')).toBeInTheDocument());
    expect(identity).toHaveValue('person@example.invalid');
    mocks.mutateAsync.mockResolvedValueOnce({ success: true, message: 'Accepted', data: null });
    await act(async () => {
      fireEvent.click(screen.getByTestId('auth-forgot-submit'));
    });
    await waitFor(() => expect(screen.getByTestId('auth-forgot-accepted-state')).toBeInTheDocument());
    expect(mocks.mutateAsync).toHaveBeenCalledTimes(2);
  });

  it('uses border-border-input for WCAG 1.4.11 contrast and recovers via ErrorBoundary Retry', () => {
    renderWithLocale('en');
    expect(screen.getByTestId('auth-forgot-identity-input').className).toContain('border-border-input');

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error('boom');
      return <span>Recovered</span>;
    }

    render(
      <PublicAuthPasswordRecoveryErrorBoundary title="Unavailable" description="Try again" retryLabel="Retry">
        <Bomb />
      </PublicAuthPasswordRecoveryErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Unavailable');
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Recovered')).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });
});

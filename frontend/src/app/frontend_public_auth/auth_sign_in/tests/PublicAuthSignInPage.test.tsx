import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PublicAuthSignInPage from '@/app/frontend_public_auth/auth_sign_in/components/PublicAuthSignInPage';
import PublicAuthSignInErrorBoundary from '@/app/frontend_public_auth/auth_sign_in/components/PublicAuthSignInErrorBoundary';
import { PublicAuthApiError } from '@/app/frontend_public_auth/auth_sign_in/api/public_auth_sign_in.api';
import enMessages from '@/app/frontend_public_auth/auth_sign_in/locales/public_auth_en.json';
import hiMessages from '@/app/frontend_public_auth/auth_sign_in/locales/public_auth_hi.json';
import { requirePublicAuthEndpointPath } from '@/app/frontend_public_auth/auth_sign_in/utils/public_auth_sign_in.utils';

const VALID_UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  mutateAsync: vi.fn(),
  mfaMutateAsync: vi.fn(),
  getKey: vi.fn(async () => '550e8400-e29b-41d4-a716-446655440000'),
  clearKey: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock('@/app/frontend_public_auth/auth_sign_in/hooks/usePublicAuthSignInMutation', () => ({
  usePublicAuthLoginMutation: () => ({ mutateAsync: mocks.mutateAsync, isPending: false }),
  usePublicAuthMfaVerifyMutation: () => ({ mutateAsync: mocks.mfaMutateAsync, isPending: false }),
  extractPublicAuthLoginValidationErrors: (error: unknown) =>
    error && typeof error === 'object' && 'validationErrors' in error && Array.isArray((error as { validationErrors?: unknown[] }).validationErrors)
      ? (error as { validationErrors: Array<{ field: string; message: string }> }).validationErrors
      : [],
  resolvePublicAuthLoginErrorMessage: () => 'Request could not be completed',
}));
vi.mock('@/app/frontend_public_auth/auth_sign_in/hooks/usePublicAuthSignInIdempotencyKey', () => ({
  usePublicAuthIdempotencyKey: () => ({ getKey: mocks.getKey, clearKey: mocks.clearKey }),
}));
vi.mock('@/app/frontend_public_auth/auth_sign_in/api/public_auth_sign_in.api', () => ({
  PublicAuthApiError: class extends Error {
    constructor(message: string, readonly code: string, readonly validationErrors = []) {
      super(message);
    }
  },
  getPublicAuthApiErrorMessage: () => 'Request could not be completed',
}));

function renderWithLocale(locale: 'en' | 'hi' = 'en') {
  const onError = vi.fn();
  const messages = locale === 'hi' ? hiMessages : enMessages;
  const view = render(
    <NextIntlClientProvider locale={locale} messages={messages} onError={onError}>
      <PublicAuthSignInPage />
    </NextIntlClientProvider>,
  );
  return { ...view, onError };
}

describe('PublicAuthSignInPage critical controls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.mutateAsync.mockReset();
    mocks.mutateAsync.mockResolvedValue({ success: true, message: 'Accepted', data: null });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    window.history.replaceState({}, '', '/');
  });

  it('fails closed for unapproved login endpoint forms', () => {
    expect(requirePublicAuthEndpointPath('/api/auth/login', 'NEXT_PUBLIC_AUTH_LOGIN_PATH')).toBe('/api/auth/login');
    expect(() => requirePublicAuthEndpointPath('https://example.invalid/login', 'NEXT_PUBLIC_AUTH_LOGIN_PATH')).toThrow();
    expect(() => requirePublicAuthEndpointPath('/api/auth/login?next=external', 'NEXT_PUBLIC_AUTH_LOGIN_PATH')).toThrow();
  });

  it('renders cleanly in EN and HI without missing translation messages', () => {
    const en = renderWithLocale('en');
    expect(en.getAllByText('Library OS').length).toBeGreaterThanOrEqual(1);
    expect(en.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(en.onError).not.toHaveBeenCalled();
    en.unmount();

    const hi = renderWithLocale('hi');
    expect(hi.getAllByText('लाइब्रेरी OS').length).toBeGreaterThanOrEqual(1);
    expect(hi.getByRole('button', { name: 'साइन इन करें' })).toBeInTheDocument();
    expect(hi.onError).not.toHaveBeenCalled();
  });

  it('never renders mock demo-fill controls in the production sign-in form', () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('NEXT_PUBLIC_AUTH_DEMO_FILL_ENABLED', 'true');
    renderWithLocale('en');
    expect(screen.queryByTestId('auth-login-demo-fill')).not.toBeInTheDocument();
  });

  it('shows registration success banner when returning from signup and exposes create account link', async () => {
    window.history.replaceState({}, '', '/auth/login?registered=1');
    renderWithLocale('en');
    expect(await screen.findByTestId('auth-login-registered-banner')).toHaveTextContent(
      enMessages.AUTH.LOGIN.registeredSuccess,
    );
    expect(screen.getByTestId('auth-login-signup-link')).toHaveAttribute('href', '/auth/signup');
  });

  it('marks required credentials semantically with DTO maxLength=255 and localized required indicator', () => {
    renderWithLocale('en');
    const emailInput = screen.getByTestId('auth-login-email-input');
    const passwordInput = screen.getByTestId('auth-login-password-input');
    expect(emailInput).toBeRequired();
    expect(passwordInput).toBeRequired();
    expect(emailInput).toHaveAttribute('maxlength', '255');
    expect(passwordInput).toHaveAttribute('maxlength', '255');
    expect(screen.getAllByText(enMessages.AUTH.COMMON.required, { selector: '.sr-only' })).toHaveLength(2);
  });

  it('focuses the first invalid field when submitting an empty form', async () => {
    renderWithLocale('en');
    const emailInput = screen.getByTestId('auth-login-email-input');
    fireEvent.click(screen.getByTestId('auth-login-submit'));
    await waitFor(() => expect(screen.getByTestId('auth-login-email-validation-error')).toBeInTheDocument());
    await waitFor(() => expect(emailInput).toHaveFocus());
  });

  it('renders a unified email+password sign-in form with no role selector tabs or hidden role input', () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('NEXT_PUBLIC_AUTH_DEMO_FILL_ENABLED', 'true');
    renderWithLocale('en');
    const emailInput = screen.getByTestId('auth-login-email-input');
    const passwordInput = screen.getByTestId('auth-login-password-input');
    expect(emailInput).toHaveValue('');
    expect(passwordInput).toHaveValue('');
    expect(screen.queryByTestId('auth-login-role-superadmin-select')).not.toBeInTheDocument();
    expect(screen.queryByTestId('auth-login-role-admin-select')).not.toBeInTheDocument();
    expect(screen.queryByTestId('auth-login-role-manager-select')).not.toBeInTheDocument();
    expect(screen.queryByTestId('auth-login-role-value')).not.toBeInTheDocument();
  });

  it('toggles password visibility using the accessible control', () => {
    renderWithLocale('en');
    const password = screen.getByTestId('auth-login-password-input');
    expect(password).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByTestId('auth-login-password-toggle'));
    expect(password).toHaveAttribute('type', 'text');
  });

  it('maps recognized server validation fields to accessible field errors without exposing server text', async () => {
    mocks.mutateAsync.mockRejectedValueOnce(
      new PublicAuthApiError('raw backend detail', 'REQUEST_REJECTED', [
        { field: 'email', message: 'Private server email detail' },
        { field: 'password', message: 'Internal password policy detail' },
      ]),
    );
    renderWithLocale('en');
    fireEvent.change(screen.getByTestId('auth-login-email-input'), { target: { value: 'person@example.invalid' } });
    fireEvent.change(screen.getByTestId('auth-login-password-input'), { target: { value: 'SyntheticPassword1' } });
    fireEvent.click(screen.getByTestId('auth-login-submit'));
    const emailError = await screen.findByTestId('auth-login-email-validation-error');
    const passwordError = await screen.findByTestId('auth-login-password-validation-error');
    expect(emailError).toHaveTextContent(enMessages.AUTH.errors.requestFailed);
    expect(passwordError).toHaveTextContent(enMessages.AUTH.errors.requestFailed);
    expect(screen.getByTestId('auth-login-email-input')).toHaveAttribute('aria-describedby', 'auth-login-email-error');
    expect(screen.getByTestId('auth-login-password-input')).toHaveAttribute('aria-describedby', 'auth-login-password-error');
    expect(screen.queryByTestId('auth-login-server-error-state')).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('Private server email detail');
  });

  it('routes unknown server validation fields to the safe root error', async () => {
    mocks.mutateAsync.mockRejectedValueOnce(
      new PublicAuthApiError('AUTH_REQUEST_REJECTED', 'REQUEST_REJECTED', [
        { field: 'accountInternalId', message: 'Private backend detail' },
      ]),
    );
    renderWithLocale('en');
    fireEvent.change(screen.getByTestId('auth-login-email-input'), { target: { value: 'person@example.invalid' } });
    fireEvent.change(screen.getByTestId('auth-login-password-input'), { target: { value: 'SyntheticPassword1' } });
    fireEvent.click(screen.getByTestId('auth-login-submit'));
    expect(await screen.findByTestId('auth-login-server-error-state')).toHaveTextContent('Request could not be completed');
    expect(document.body).not.toHaveTextContent('Private backend detail');
  });

  it('locks credentials while pending, permits retry after rejection, and redirects strictly by server-verified role', async () => {
    let rejectLogin!: (reason?: unknown) => void;
    mocks.mutateAsync.mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectLogin = reject; }));
    renderWithLocale('en');
    const email = screen.getByTestId('auth-login-email-input');
    const password = screen.getByTestId('auth-login-password-input');
    fireEvent.change(email, { target: { value: 'person@example.invalid' } });
    fireEvent.change(password, { target: { value: 'SyntheticPassword1' } });
    fireEvent.click(screen.getByTestId('auth-login-submit'));

    await waitFor(() => expect(screen.getByTestId('auth-login-submit')).toBeDisabled());
    expect(email).toBeDisabled();
    expect(password).toBeDisabled();
    expect(screen.getByTestId('auth-login-password-toggle')).toBeDisabled();

    await act(async () => { rejectLogin(new Error('temporary rejection')); });
    await waitFor(() => expect(screen.getByTestId('auth-login-server-error-state')).toBeInTheDocument());
    expect(email).toBeEnabled();
    expect(password).toBeEnabled();
    expect(email).toHaveValue('person@example.invalid');

    mocks.mutateAsync.mockResolvedValueOnce({
      success: true,
      message: 'Accepted',
      data: {
        sessionId: '22222222-2222-4222-8222-222222222222',
        userId: '33333333-3333-4333-8333-333333333333',
        email: 'person@example.invalid',
        displayName: 'Platform Owner',
        role: 'superadmin',
        expiresAt: '2026-12-08T00:00:00.000Z',
      },
    });
    fireEvent.click(screen.getByTestId('auth-login-submit'));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/superadmin/superadmin_dashboard'));
    expect(mocks.mutateAsync).toHaveBeenLastCalledWith({
      payload: { email: 'person@example.invalid', password: 'SyntheticPassword1' },
      idempotencyKey: VALID_UUID_V4,
    });
    expect(mocks.mutateAsync).toHaveBeenCalledTimes(2);
  });

  it('fails closed without redirecting when login succeeds without a server-verified role', async () => {
    mocks.mutateAsync.mockResolvedValueOnce({ success: true, message: 'Accepted', data: null });
    renderWithLocale('en');
    fireEvent.change(screen.getByTestId('auth-login-email-input'), { target: { value: 'person@example.invalid' } });
    fireEvent.change(screen.getByTestId('auth-login-password-input'), { target: { value: 'SyntheticPassword1' } });
    fireEvent.click(screen.getByTestId('auth-login-submit'));
    expect(await screen.findByTestId('auth-login-server-error-state')).toHaveTextContent(enMessages.AUTH.errors.unexpected);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it.each([
    ['superadmin', '/superadmin/superadmin_dashboard'],
    ['admin', '/admin'],
    ['manager', '/manager'],
  ] as const)('redirects %s logins to %s using only server-returned role', async (role, expectedPath) => {
    mocks.mutateAsync.mockResolvedValueOnce({
      success: true,
      message: 'Accepted',
      data: {
        sessionId: '22222222-2222-4222-8222-222222222222',
        userId: '33333333-3333-4333-8333-333333333333',
        email: `${role}@example.invalid`,
        displayName: role,
        role,
        expiresAt: '2026-12-08T00:00:00.000Z',
      },
    });
    renderWithLocale('en');
    fireEvent.change(screen.getByTestId('auth-login-email-input'), { target: { value: `${role}@example.invalid` } });
    fireEvent.change(screen.getByTestId('auth-login-password-input'), { target: { value: 'SyntheticPassword1' } });
    fireEvent.click(screen.getByTestId('auth-login-submit'));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith(expectedPath));
  });

  it('uses a single h1 heading, non-clipped main container, and native WhatsApp token', () => {
    renderWithLocale('en');
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Sign In');

    const main = screen.getByRole('main');
    expect(main.className).not.toContain('lg:overflow-hidden');
    expect(main.className).not.toContain('lg:max-h-screen');

    const whatsapp = screen.getByTestId('auth-login-whatsapp-enquiry');
    expect(whatsapp.className).toContain('bg-social-whatsapp');
    expect(whatsapp.className).toContain('text-on-primary');
  });

  it('redirects using the server-verified role and mustChangePassword flag', async () => {
    mocks.mutateAsync.mockResolvedValueOnce({
      success: true,
      message: 'Accepted',
      data: {
        sessionId: '22222222-2222-4222-8222-222222222222',
        userId: '33333333-3333-4333-8333-333333333333',
        email: 'person@example.invalid',
        displayName: 'Aarav Mehta',
        role: 'manager',
        expiresAt: '2026-12-08T00:00:00.000Z',
        mustChangePassword: true,
      },
    });
    renderWithLocale('en');
    fireEvent.change(screen.getByTestId('auth-login-email-input'), { target: { value: 'person@example.invalid' } });
    fireEvent.change(screen.getByTestId('auth-login-password-input'), { target: { value: 'SyntheticPassword1' } });
    fireEvent.click(screen.getByTestId('auth-login-submit'));
    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith(
        '/manager/manager_settings/settings_security?tab=password&forcePasswordReset=1',
      ),
    );
  });

  it('recovers cleanly via Retry when the section ErrorBoundary catches a render error', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error('boom');
      return <span>Recovered</span>;
    }

    render(
      <PublicAuthSignInErrorBoundary title="Unavailable" description="Try again" retryLabel="Retry">
        <Bomb />
      </PublicAuthSignInErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Unavailable');
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Recovered')).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });
});

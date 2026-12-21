import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PublicAuthRegistrationPage from '@/app/frontend_public_auth/auth_account_registration/components/PublicAuthRegistrationPage';
import PublicAuthRegistrationErrorBoundary from '@/app/frontend_public_auth/auth_account_registration/components/PublicAuthRegistrationErrorBoundary';
import enMessages from '@/app/frontend_public_auth/auth_account_registration/locales/public_auth_en.json';
import hiMessages from '@/app/frontend_public_auth/auth_account_registration/locales/public_auth_hi.json';
import { requirePublicAuthRegistrationEndpointPath } from '@/app/frontend_public_auth/auth_account_registration/utils/public_auth_registration.utils';

const VALID_UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';
const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  getKey: vi.fn(async () => VALID_UUID_V4),
  clearKey: vi.fn(),
  replace: vi.fn(),
  push: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace, push: mocks.push }) }));
vi.mock('@/app/frontend_public_auth/auth_account_registration/hooks/usePublicAuthRegistrationMutation', () => ({
  usePublicAuthRegistrationMutation: () => ({ mutateAsync: mocks.mutateAsync, isPending: false }),
  extractPublicAuthRegistrationValidationErrors: () => [],
  resolvePublicAuthRegistrationErrorMessage: () => 'Request could not be completed',
}));
vi.mock('@/app/frontend_public_auth/auth_account_registration/hooks/usePublicAuthRegistrationIdempotencyKey', () => ({
  usePublicAuthRegistrationIdempotencyKey: () => ({ getKey: mocks.getKey, clearKey: mocks.clearKey }),
}));

function renderWithLocale(locale: 'en' | 'hi' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
      <PublicAuthRegistrationPage />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.mutateAsync.mockReset();
  mocks.mutateAsync.mockResolvedValue({ success: true, message: 'Accepted', data: null });
});

afterEach(() => vi.unstubAllEnvs());

describe('PublicAuthRegistrationPage critical controls', () => {
  it('fails closed for absolute or query-bearing registration endpoint values', () => {
    expect(requirePublicAuthRegistrationEndpointPath('/api/auth/signup')).toBe('/api/auth/signup');
    expect(() => requirePublicAuthRegistrationEndpointPath('https://example.invalid/signup')).toThrow();
    expect(() => requirePublicAuthRegistrationEndpointPath('/api/auth/signup?redirect=external')).toThrow();
  });

  it('never renders mock demo-fill controls in the production registration form', () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('NEXT_PUBLIC_AUTH_DEMO_FILL_ENABLED', 'true');
    renderWithLocale('en');
    expect(screen.queryByTestId('auth-signup-demo-fill')).not.toBeInTheDocument();
  });

  it('renders localized copy cleanly in both English and Hindi with zero missing keys', () => {
    const { unmount } = renderWithLocale('en');
    expect(screen.getByText('Library OS')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Create a library account' })).toBeInTheDocument();
    expect(screen.queryByText(/MISSING_MESSAGE/)).not.toBeInTheDocument();
    unmount();

    renderWithLocale('hi');
    expect(screen.getByText('लाइब्रेरी OS')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'लाइब्रेरी खाता बनाएँ' })).toBeInTheDocument();
    expect(screen.queryByText(/MISSING_MESSAGE/)).not.toBeInTheDocument();
  });

  it('sanitizes non-phone characters (including hyphens) and enforces dirty-form leave dialog Tab trap + Escape restore', () => {
    renderWithLocale('en');
    const phone = screen.getByTestId('auth-signup-phone-input');
    fireEvent.change(phone, { target: { value: '+91 abc-98765' } });
    expect(phone).toHaveValue('+91 98765');

    const backLink = screen.getByTestId('auth-signup-back-to-login-link');
    fireEvent.click(backLink);
    expect(screen.getByTestId('auth-signup-leave-dialog')).toBeInTheDocument();

    const cancelBtn = screen.getByTestId('auth-signup-leave-cancel');
    const confirmBtn = screen.getByTestId('auth-signup-leave-confirm');
    expect(cancelBtn).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(confirmBtn).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(cancelBtn).toHaveFocus();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('auth-signup-leave-dialog')).not.toBeInTheDocument();
    expect(backLink).toHaveFocus();

    fireEvent.click(backLink);
    fireEvent.click(screen.getByTestId('auth-signup-leave-confirm'));
    expect(mocks.push).toHaveBeenCalledWith('/auth/login');
  });

  it('marks all schema-required visible signup fields as required and mirrors backend DTO max lengths', () => {
    renderWithLocale('en');
    expect(screen.getByTestId('auth-signup-owner-name-input')).toHaveAttribute('maxLength', '120');
    expect(screen.getByTestId('auth-signup-library-name-input')).toHaveAttribute('maxLength', '160');
    expect(screen.getByTestId('auth-signup-email-input')).toHaveAttribute('maxLength', '255');
    expect(screen.getByTestId('auth-signup-password-input')).toHaveAttribute('maxLength', '128');
    expect(screen.getByTestId('auth-signup-confirm-password-input')).toHaveAttribute('maxLength', '128');

    for (const testId of [
      'auth-signup-owner-name-input',
      'auth-signup-library-name-input',
      'auth-signup-email-input',
      'auth-signup-phone-input',
      'auth-signup-password-input',
      'auth-signup-confirm-password-input',
    ]) {
      expect(screen.getByTestId(testId)).toBeRequired();
    }
    expect(screen.getAllByText('required', { selector: '.sr-only' }).length).toBe(6);
  });

  it('focuses the first invalid field when submitted empty', async () => {
    renderWithLocale('en');
    fireEvent.click(screen.getByTestId('auth-signup-submit'));
    await waitFor(() => expect(screen.getByTestId('auth-signup-owner-validation-error')).toBeInTheDocument());
    await waitFor(() => expect(screen.getByTestId('auth-signup-owner-name-input')).toHaveFocus());
  });

  it('toggles password visibility and renders semantic accessible strength meter classes', () => {
    renderWithLocale('en');
    const password = screen.getByTestId('auth-signup-password-input');
    fireEvent.change(password, { target: { value: 'SyntheticPassword1!' } });
    fireEvent.click(screen.getByTestId('auth-signup-password-toggle'));
    expect(password).toHaveAttribute('type', 'text');
    expect(password).toHaveValue('SyntheticPassword1!');

    const desc = screen.getByTestId('auth-password-strength-description');
    expect(desc).toHaveClass('text-success-text');
  });

  it('locks signup fields while pending and restores them for retry after rejection', async () => {
    let rejectSignup!: (reason?: unknown) => void;
    mocks.mutateAsync.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectSignup = reject;
        }),
    );
    renderWithLocale('en');
    const owner = screen.getByTestId('auth-signup-owner-name-input');
    const library = screen.getByTestId('auth-signup-library-name-input');
    const email = screen.getByTestId('auth-signup-email-input');
    const phone = screen.getByTestId('auth-signup-phone-input');
    const password = screen.getByTestId('auth-signup-password-input');
    const confirm = screen.getByTestId('auth-signup-confirm-password-input');
    fireEvent.change(owner, { target: { value: 'Audit User' } });
    fireEvent.change(library, { target: { value: 'Example Library' } });
    fireEvent.change(email, { target: { value: 'person@example.invalid' } });
    fireEvent.change(phone, { target: { value: '+919876543210' } });
    fireEvent.change(password, { target: { value: 'SyntheticPassword1' } });
    fireEvent.change(confirm, { target: { value: 'SyntheticPassword1' } });
    fireEvent.click(screen.getByTestId('auth-signup-submit'));

    await waitFor(() => expect(screen.getByTestId('auth-signup-submit')).toBeDisabled());
    for (const control of [owner, library, email, phone, password, confirm]) expect(control).toBeDisabled();
    expect(screen.getByTestId('auth-signup-password-toggle')).toBeDisabled();
    expect(screen.getByTestId('auth-signup-confirm-password-toggle')).toBeDisabled();

    await act(async () => {
      rejectSignup(new Error('temporary rejection'));
    });
    await waitFor(() => expect(screen.getByTestId('auth-signup-server-error-state')).toBeInTheDocument());
    expect(owner).toBeEnabled();
    expect(email).toHaveValue('person@example.invalid');
    expect(password).toHaveValue('SyntheticPassword1');

    mocks.mutateAsync.mockResolvedValueOnce({ success: true, message: 'Accepted', data: null });
    fireEvent.click(screen.getByTestId('auth-signup-submit'));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/auth/login?registered=1'));
    expect(mocks.mutateAsync).toHaveBeenLastCalledWith({
      payload: {
        ownerName: 'Audit User',
        libraryName: 'Example Library',
        email: 'person@example.invalid',
        phone: '+919876543210',
        password: 'SyntheticPassword1',
      },
      idempotencyKey: VALID_UUID_V4,
    });
    expect(mocks.mutateAsync).toHaveBeenCalledTimes(2);
  });

  it('uses border-border-input for WCAG 1.4.11 contrast, min-h-11 login link, and ErrorBoundary retry', () => {
    renderWithLocale('en');
    expect(screen.getByTestId('auth-signup-owner-name-input').className).toContain('border-border-input');
    expect(screen.getByTestId('auth-signup-back-to-login-link').className).toContain('min-h-11');

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error('boom');
      return <span>Recovered</span>;
    }

    render(
      <PublicAuthRegistrationErrorBoundary title="Unavailable" description="Try again" retryLabel="Retry">
        <Bomb />
      </PublicAuthRegistrationErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Unavailable');
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Recovered')).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });
});

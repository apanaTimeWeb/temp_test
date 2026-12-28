import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PublicAuthPasswordResetErrorBoundary from '@/app/frontend_public_auth/auth_password_reset/components/PublicAuthPasswordResetErrorBoundary';
import PublicAuthResetPasswordPage from '@/app/frontend_public_auth/auth_password_reset/components/PublicAuthResetPasswordPage';
import enMessages from '@/app/frontend_public_auth/auth_password_reset/locales/public_auth_en.json';
import hiMessages from '@/app/frontend_public_auth/auth_password_reset/locales/public_auth_hi.json';
import { requirePublicAuthPasswordResetEndpointPath } from '@/app/frontend_public_auth/auth_password_reset/utils/public_auth_password_reset.utils';

const VALID_UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';
const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  getKey: vi.fn(async () => VALID_UUID_V4),
  clearKey: vi.fn(),
  push: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, replace: vi.fn() }) }));
vi.mock('@/app/frontend_public_auth/auth_password_reset/hooks/usePublicAuthPasswordResetMutation', () => ({
  usePublicAuthPasswordResetMutation: () => ({ mutateAsync: mocks.mutateAsync, isPending: false }),
  extractPublicAuthPasswordResetValidationErrors: () => [],
  resolvePublicAuthPasswordResetErrorMessage: () => 'Request could not be completed',
}));
vi.mock('@/app/frontend_public_auth/auth_password_reset/hooks/usePublicAuthPasswordResetIdempotencyKey', () => ({
  usePublicAuthPasswordResetIdempotencyKey: () => ({ getKey: mocks.getKey, clearKey: mocks.clearKey }),
}));

function renderWithLocale(locale: 'en' | 'hi' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
      <PublicAuthResetPasswordPage />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.mutateAsync.mockReset();
  mocks.mutateAsync.mockResolvedValue({ success: true, message: 'Accepted', data: null });
});

afterEach(() => vi.unstubAllEnvs());

describe('PublicAuthResetPasswordPage critical controls', () => {
  it('fails closed for absolute or query-bearing reset endpoint values', () => {
    expect(requirePublicAuthPasswordResetEndpointPath('/api/auth/reset-password')).toBe('/api/auth/reset-password');
    expect(() => requirePublicAuthPasswordResetEndpointPath('https://example.invalid/reset')).toThrow();
    expect(() => requirePublicAuthPasswordResetEndpointPath('/api/auth/reset-password?token=bad')).toThrow();
  });

  it('never renders mock demo-fill controls in the production reset form', () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('NEXT_PUBLIC_AUTH_DEMO_FILL_ENABLED', 'true');
    renderWithLocale('en');
    expect(screen.queryByTestId('auth-reset-demo-fill')).not.toBeInTheDocument();
  });

  it('renders localized copy cleanly in both English and Hindi with zero missing keys', () => {
    const { unmount } = renderWithLocale('en');
    expect(screen.getByText('Library OS')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Reset password' })).toBeInTheDocument();
    expect(screen.queryByText(/MISSING_MESSAGE/)).not.toBeInTheDocument();
    unmount();

    renderWithLocale('hi');
    expect(screen.getByText('लाइब्रेरी OS')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'पासवर्ड रीसेट करें' })).toBeInTheDocument();
    expect(screen.queryByText(/MISSING_MESSAGE/)).not.toBeInTheDocument();
  });

  it('guards dirty navigation when requesting a new recovery code and supports Escape focus restore', async () => {
    renderWithLocale('en');
    await act(async () => {
      fireEvent.change(screen.getByTestId('auth-reset-otp-digit-1-input'), { target: { value: '1' } });
    });
    const link = screen.getByTestId('auth-reset-request-new-code-link');
    fireEvent.click(link);
    expect(await screen.findByTestId('auth-reset-leave-dialog')).toBeInTheDocument();

    const cancelButton = screen.getByTestId('auth-reset-leave-cancel');
    const confirmButton = screen.getByTestId('auth-reset-leave-confirm');
    expect(cancelButton).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(confirmButton).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(cancelButton).toHaveFocus();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('auth-reset-leave-dialog')).not.toBeInTheDocument();
    expect(link).toHaveFocus();

    fireEvent.click(link);
    fireEvent.click(screen.getByTestId('auth-reset-leave-confirm'));
    expect(mocks.push).toHaveBeenCalledWith('/auth/forgot-password');
  });

  it('uses border-border-input, 320px-safe card padding, 44px link target, and ErrorBoundary retry recovery', () => {
    renderWithLocale('en');
    expect(screen.getByTestId('auth-reset-password-input')).toHaveClass('border-border-input', 'focus-visible:ring-focus-ring');
    expect(screen.getByTestId('auth-reset-otp-digit-1-input')).toHaveClass('border-border-input', 'focus-visible:ring-focus-ring');
    expect(screen.getByTestId('auth-reset-request-new-code-link')).toHaveClass('inline-flex', 'min-h-11', 'items-center');
    const main = screen.getByRole('main');
    expect(main).toHaveClass('p-2');
    const card = main.querySelector('section');
    expect(card).toHaveClass('px-2');

    let shouldThrow = true;
    const ThrowOnce = () => {
      if (shouldThrow) throw new Error('boom');
      return <p>Recovered content</p>;
    };
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <PublicAuthPasswordResetErrorBoundary title="Error" description="Fallback" retryLabel="Retry">
        <ThrowOnce />
      </PublicAuthPasswordResetErrorBoundary>,
    );
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Recovered content')).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });

  it('marks identity, OTP, and both password fields as required with DTO maxLength limits', () => {
    renderWithLocale('en');
    for (const testId of [
      'auth-reset-identity-input',
      'auth-reset-otp-digit-1-input',
      'auth-reset-otp-digit-2-input',
      'auth-reset-otp-digit-3-input',
      'auth-reset-otp-digit-4-input',
      'auth-reset-otp-digit-5-input',
      'auth-reset-otp-digit-6-input',
      'auth-reset-password-input',
      'auth-reset-confirm-password-input',
    ]) {
      expect(screen.getByTestId(testId)).toBeRequired();
    }
    expect(screen.getByTestId('auth-reset-identity-input')).toHaveAttribute('maxLength', '254');
    expect(screen.getByTestId('auth-reset-password-input')).toHaveAttribute('maxLength', '128');
    expect(screen.getByTestId('auth-reset-confirm-password-input')).toHaveAttribute('maxLength', '128');
    expect(screen.getAllByText('required', { selector: '.sr-only' }).length).toBe(4);
  });

  it('keeps the six-digit OTP value synchronized with the visible OTP group', () => {
    renderWithLocale('en');
    const digits = screen.getAllByRole('textbox', { name: /digit/i });
    const firstDigit = digits[0];
    const secondDigit = digits[1];
    if (!firstDigit || !secondDigit) throw new Error('Expected OTP digit inputs');
    fireEvent.change(firstDigit, { target: { value: '1' } });
    fireEvent.change(secondDigit, { target: { value: '2' } });
    expect(screen.getByTestId('auth-reset-otp-value')).toHaveValue('12');
  });

  it('distributes pasted OTP digits across the six slots', () => {
    renderWithLocale('en');
    fireEvent.paste(screen.getByTestId('auth-reset-otp-group'), { clipboardData: { getData: () => '12 34-56' } });
    expect(screen.getByTestId('auth-reset-otp-value')).toHaveValue('123456');
    for (const [index, digit] of Array.from('123456'.split('').entries())) {
      expect(screen.getByTestId(`auth-reset-otp-digit-${index + 1}-input`)).toHaveValue(digit);
    }
  });

  it('moves OTP focus with arrow keys and backspace', () => {
    renderWithLocale('en');
    const first = screen.getByTestId('auth-reset-otp-digit-1-input');
    const second = screen.getByTestId('auth-reset-otp-digit-2-input');
    const third = screen.getByTestId('auth-reset-otp-digit-3-input');
    third.focus();
    fireEvent.keyDown(third, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: 'Backspace' });
    expect(document.activeElement).toBe(first);
  });

  it('associates OTP validation feedback with every digit input and focuses first invalid control', async () => {
    renderWithLocale('en');
    fireEvent.change(screen.getByTestId('auth-reset-identity-input'), { target: { value: 'qa@library.test' } });
    fireEvent.click(screen.getByTestId('auth-reset-submit'));
    const error = await screen.findByTestId('auth-reset-otp-validation-error');
    const digits = screen.getAllByRole('textbox', { name: /digit/i });
    expect(error).toHaveAttribute('id', 'auth-reset-otp-error');
    for (const digit of digits) {
      expect(digit).toHaveAttribute('aria-invalid', 'true');
      expect(digit).toHaveAttribute('aria-describedby', 'auth-reset-otp-error');
    }
    await waitFor(() => expect(digits[0]).toHaveFocus());
  });

  it('locks identity/OTP/password controls while pending and allows retry after rejection', async () => {
    let rejectReset!: (reason?: unknown) => void;
    mocks.mutateAsync.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectReset = reject;
        }),
    );
    renderWithLocale('en');
    const identity = screen.getByTestId('auth-reset-identity-input');
    fireEvent.change(identity, { target: { value: 'qa@library.test' } });
    const digits = screen.getAllByRole('textbox', { name: /digit/i });
    for (const [index, digit] of Array.from('123456'.split('').entries())) {
      const slot = digits[index];
      if (!slot) throw new Error(`Expected OTP digit slot ${index + 1}`);
      fireEvent.change(slot, { target: { value: digit } });
    }
    const password = screen.getByTestId('auth-reset-password-input');
    const confirm = screen.getByTestId('auth-reset-confirm-password-input');
    fireEvent.change(password, { target: { value: 'SyntheticPassword1' } });
    fireEvent.change(confirm, { target: { value: 'SyntheticPassword1' } });
    fireEvent.click(screen.getByTestId('auth-reset-submit'));

    await waitFor(() => expect(screen.getByTestId('auth-reset-submit')).toBeDisabled());
    expect(identity).toBeDisabled();
    for (const digit of digits) expect(digit).toBeDisabled();
    expect(password).toBeDisabled();
    expect(confirm).toBeDisabled();
    expect(screen.getByTestId('auth-reset-password-toggle')).toBeDisabled();
    expect(screen.getByTestId('auth-reset-confirm-password-toggle')).toBeDisabled();

    await act(async () => {
      rejectReset(new Error('temporary rejection'));
    });
    await waitFor(() => expect(screen.getByTestId('auth-reset-server-error-state')).toBeInTheDocument());
    expect(identity).toBeEnabled();
    expect(digits[0]).toBeEnabled();
    expect(password).toBeEnabled();
    expect(password).toHaveValue('SyntheticPassword1');
    expect(confirm).toHaveValue('SyntheticPassword1');

    mocks.mutateAsync.mockResolvedValueOnce({ success: true, message: 'Accepted', data: null });
    fireEvent.click(screen.getByTestId('auth-reset-submit'));
    await waitFor(() => expect(screen.getByTestId('auth-reset-completed-state')).toBeInTheDocument());
    expect(mocks.mutateAsync).toHaveBeenLastCalledWith({
      payload: { identity: 'qa@library.test', otp: '123456', newPassword: 'SyntheticPassword1' },
      idempotencyKey: VALID_UUID_V4,
    });
    expect(mocks.mutateAsync).toHaveBeenCalledTimes(2);
  });
});

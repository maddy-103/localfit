import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { I18nProvider } from '@/i18n';
import { en } from '@/i18n/en';
import LoginPage from '../LoginPage';

function OtpTarget() {
  const location = useLocation();
  return <div data-testid="otp-state">{JSON.stringify(location.state)}</div>;
}

function renderLogin(path = '/login') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <I18nProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login/otp" element={<OtpTarget />} />
        </Routes>
      </I18nProvider>
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('Unified sign-in / sign-up entry', () => {
  it('shows one entry for all roles with no role picker', () => {
    renderLogin();
    expect(screen.getByRole('heading', { name: en['route.login'] })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: en['auth.tabSignIn'] })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: en['auth.tabSignUp'] })).toBeInTheDocument();
    expect(screen.queryByText(/sign in as/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /admin/i })).not.toBeInTheDocument();
  });

  it('sends a phone number to the OTP step', () => {
    renderLogin('/login?returnTo=/bag');
    fireEvent.change(screen.getByLabelText(en['auth.phoneLabel']), { target: { value: '9886022110' } });
    fireEvent.click(screen.getByRole('button', { name: en['auth.sendCode'] }));
    expect(screen.getByTestId('otp-state')).toHaveTextContent('"phone":"9886022110"');
    expect(screen.getByTestId('otp-state')).toHaveTextContent('"returnTo":"/bag"');
  });

  it('opens sign-up from ?mode=signup and carries the new name to OTP', () => {
    renderLogin('/login?mode=signup');
    expect(screen.getByRole('heading', { name: en['auth.signupHeading'] })).toBeInTheDocument();
    expect(screen.getByText(en['auth.offerNote'])).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: en['auth.createAccount'] }));
    expect(screen.getByText(en['auth.nameError'])).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(en['auth.nameLabel']), { target: { value: 'Ananya Iyer' } });
    fireEvent.change(screen.getByLabelText(en['auth.phoneLabel']), { target: { value: '9886022110' } });
    fireEvent.click(screen.getByRole('button', { name: en['auth.createAccount'] }));

    const state = screen.getByTestId('otp-state');
    expect(state).toHaveTextContent('"name":"Ananya Iyer"');
    expect(state).toHaveTextContent('"isNew":true');
  });
});

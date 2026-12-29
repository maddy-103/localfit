import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { I18nProvider } from '@/i18n';
import { AppErrorScreen } from '../AppErrorBoundary';

function Broken(): JSX.Element {
  throw new Error('render exploded');
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AppErrorScreen', () => {
  it('shows a localized error state instead of a blank screen', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <I18nProvider>
        <AppErrorScreen>
          <Broken />
        </AppErrorScreen>
      </I18nProvider>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('DressNow could not load')).toBeInTheDocument();
    expect(screen.getByText(/Reload the page/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('renders children normally when nothing throws', () => {
    render(
      <I18nProvider>
        <AppErrorScreen>
          <p>Home is here</p>
        </AppErrorScreen>
      </I18nProvider>,
    );

    expect(screen.getByText('Home is here')).toBeInTheDocument();
  });
});

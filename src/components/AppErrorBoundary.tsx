import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from '@/components/ui/ErrorState';
import { useI18n } from '@/i18n';

interface BoundaryProps {
  children: ReactNode;
  title: string;
  message: string;
  retryLabel: string;
  onRetry: () => void;
}

interface BoundaryState {
  failed: boolean;
}

/**
 * Last line of defence against a blank screen: an unexpected render error
 * shows a localized, actionable error state instead of an empty root element.
 */
export class AppErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) console.error('App render failed', error, info);
  }

  render() {
    if (this.state.failed) {
      return (
        <ErrorState
          title={this.props.title}
          message={this.props.message}
          retryLabel={this.props.retryLabel}
          onRetry={this.props.onRetry}
        />
      );
    }
    return this.props.children;
  }
}

/** Connects the boundary to i18n so no user-facing copy is hard-coded. */
export function AppErrorScreen({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <AppErrorBoundary
      title={t('app.errorTitle')}
      message={t('app.errorBody')}
      retryLabel={t('common.retry')}
      onRetry={() => window.location.reload()}
    >
      {children}
    </AppErrorBoundary>
  );
}

import { RouterProvider } from 'react-router-dom';
import { I18nProvider } from '@/i18n';
import { AppErrorScreen } from '@/components/AppErrorBoundary';
import { ToastProvider } from '@/components/ui/Toast';
import { router } from '@/routes/router';

export default function App() {
  return (
    <I18nProvider>
      <AppErrorScreen>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AppErrorScreen>
    </I18nProvider>
  );
}

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/src/components/ui/primitives';
import { AppProvider, useApp } from '@/src/context/AppContext';
import { OnboardingPage } from '@/src/pages/OnboardingPage';
import { DashboardPage } from '@/src/pages/DashboardPage';
import { CaptureWorkspacePage } from '@/src/pages/CaptureWorkspacePage';
import { DiagnosisWorkspacePage } from '@/src/pages/DiagnosisWorkspacePage';
import { DiagnosticReportPage } from '@/src/pages/DiagnosticReportPage';
import { HistoryPage } from '@/src/pages/HistoryPage';
import { SettingsPage } from '@/src/pages/SettingsPage';

function HomeEntry() {
  const { settings } = useApp();
  const [searchParams] = useSearchParams();
  const autostart = searchParams.get('autostart') === '1';

  if (!settings.hasCompletedOnboarding && !autostart) {
    return <OnboardingPage />;
  }
  return <DashboardPage />;
}

export default function App() {
  return (
    <AppProvider>
      <TooltipProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeEntry />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/workspace/new" element={<CaptureWorkspacePage />} />
            <Route path="/workspace/:id" element={<DiagnosisWorkspacePage />} />
            <Route path="/report/:id" element={<DiagnosticReportPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                borderRadius: '1rem',
                border: '1px solid var(--dc-border)',
                background: 'var(--dc-surface)',
                color: 'var(--dc-ink)',
              },
            }}
          />
        </BrowserRouter>
      </TooltipProvider>
    </AppProvider>
  );
}

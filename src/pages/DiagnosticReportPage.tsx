import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button } from '@/src/components/ui/button';
import { DiagnosticReport } from '@/src/components/report/DiagnosticReport';
import { EmptyState } from '@/src/components/shared/FeedbackStates';
import { useApp } from '@/src/context/AppContext';

export function DiagnosticReportPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getSessionById } = useApp();
  const session = id ? getSessionById(id) : undefined;

  if (!session) {
    return (
      <AppShell title="Diagnostic report" backTo="/history">
        <EmptyState
          title="Report not found"
          description="We could not locate that diagnostic session. Choose a session from your history or start a new circuit capture."
          actionLabel="View session history"
          onAction={() => navigate('/history')}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Diagnostic report"
      backTo={`/workspace/${session.id}`}
      rightAction={
        <Button variant="outline" size="sm" asChild>
          <Link to={`/workspace/${session.id}`}>
            <ArrowLeft className="h-4 w-4" />
            <span>Back to workspace</span>
          </Link>
        </Button>
      }
    >
      <DiagnosticReport session={session} />
    </AppShell>
  );
}

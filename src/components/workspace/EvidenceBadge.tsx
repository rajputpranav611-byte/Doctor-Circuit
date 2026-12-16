import React from 'react';
import { AlertCircle, CheckCircle2, HelpCircle, Gauge } from 'lucide-react';
import { Badge } from '@/src/components/ui/badge';
import { EVIDENCE_STATUS_META, VERIFICATION_STATUS_META } from '@/src/utils/diagnostics';
import type { EvidenceStatus, VerificationStatus } from '@/src/types/circuit';

const EVIDENCE_ICONS: Record<EvidenceStatus, React.ReactNode> = {
  confirmed_deterministic: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
  visually_suspected: <AlertCircle className="h-3.5 w-3.5 shrink-0" />,
  needs_more_evidence: <HelpCircle className="h-3.5 w-3.5 shrink-0" />,
  measurement_required: <Gauge className="h-3.5 w-3.5 shrink-0" />,
};

export function EvidenceBadge({
  status,
  short = false,
}: {
  status: EvidenceStatus;
  short?: boolean;
}) {
  const meta = EVIDENCE_STATUS_META[status];
  return (
    <Badge variant={meta.variant}>
      {EVIDENCE_ICONS[status]}
      <span>{short ? meta.shortLabel : meta.label}</span>
    </Badge>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const meta = VERIFICATION_STATUS_META[status];
  return (
    <Badge variant={meta.variant}>
      {status === 'measurement_confirmed' ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      )}
      <span>{meta.label}</span>
    </Badge>
  );
}

import type { Provenance } from '@learning-lab/shared';

const LABELS: Record<Provenance, string> = {
  sample: 'Sample content',
  live: 'Live AI',
  demo: 'Demo / offline',
};

export function ProvenanceBadge({ provenance }: { provenance: Provenance }) {
  return <span className={`badge badge-${provenance}`}>{LABELS[provenance]}</span>;
}

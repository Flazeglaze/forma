import { Trophy } from 'lucide-react';

/** Small mint badge for a live or summarized personal record. Not interactive. */
export function PrBadge({ label }: { label: string }) {
  return (
    <span className="pr-badge">
      <Trophy size={11} strokeWidth={2.4} aria-hidden="true" />
      {label}
    </span>
  );
}

import { AlertTriangle, Check } from 'lucide-react';
import type { SaveStatus } from '../data';

const COPY: Record<SaveStatus, { label: string; title: string }> = {
  saved: {
    label: 'Saved offline',
    title: 'Every change is saved in this browser on this device.',
  },
  full: {
    label: 'Not saved',
    title:
      'Device storage is full or blocked. Changes stay in this tab only. Export a backup from Dashboard.',
  },
  unavailable: {
    label: 'Not saved',
    title: 'This browser blocks local storage. Changes stay in this tab only.',
  },
};

/** Small status pill that shows whether the last change reached local storage. */
export function SaveStatusChip({ status }: { status: SaveStatus }) {
  const copy = COPY[status];
  return (
    <span
      className={`save-chip${status === 'saved' ? ' is-saved' : ' is-error'}`}
      role="status"
      aria-live="polite"
      aria-label={status === 'saved' ? undefined : `Not saved. ${copy.title}`}
      title={copy.title}
    >
      {status === 'saved' ? (
        <Check size={12} strokeWidth={3} aria-hidden="true" />
      ) : (
        <AlertTriangle size={12} strokeWidth={2.4} aria-hidden="true" />
      )}
      {copy.label}
    </span>
  );
}

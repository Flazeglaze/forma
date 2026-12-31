import { useEffect, useRef } from 'react';
import { Check, Trophy, X } from 'lucide-react';
import type { WeightUnit, WorkoutSummary } from '../types';
import { formatDuration, formatShortDate } from '../lib/date';
import { formatInt } from '../lib/format';
import { formatVolume } from '../lib/training';
import { convertVolumeKg, formatWeightPair } from '../lib/units';
import { PrBadge } from './PrBadge';

interface WorkoutSummaryModalProps {
  summary: WorkoutSummary | null;
  unit: WeightUnit;
  onClose: () => void;
}

/** Post-workout summary: volume, duration, sets done and the PRs hit. */
export function WorkoutSummaryModal({ summary, unit, onClose }: WorkoutSummaryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (summary && !dialog.open) dialog.showModal();
    if (!summary && dialog.open) dialog.close();
  }, [summary]);

  if (!summary) return null;

  const prCount = summary.prs.reduce(
    (total, pr) => total + (pr.weightPr ? 1 : 0) + (pr.volumePr ? 1 : 0),
    0,
  );
  const volume = formatInt(Math.round(convertVolumeKg(summary.volumeKg, unit)));

  return (
    <dialog
      ref={dialogRef}
      className="summary-dialog"
      aria-labelledby="summary-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="summary-panel glass-panel">
        <button
          type="button"
          className="icon-btn ghost summary-close"
          onClick={onClose}
          aria-label="Close workout summary"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <header className="summary-head">
          <span className="summary-medal" aria-hidden="true">
            <Trophy size={26} strokeWidth={2.1} />
          </span>
          <h2 id="summary-title">Workout complete</h2>
          <p>
            {summary.title} · {formatShortDate(summary.date)}
          </p>
        </header>

        <div className="summary-stats">
          <div className="summary-stat">
            <span>Volume</span>
            <strong className="tabular">
              {volume} <small>{unit}</small>
            </strong>
          </div>
          <div className="summary-stat">
            <span>Duration</span>
            <strong className="tabular">{formatDuration(summary.durationMin)}</strong>
          </div>
          <div className="summary-stat">
            <span>Sets completed</span>
            <strong className="tabular">{summary.setsCount}</strong>
          </div>
          <div className="summary-stat">
            <span>PRs hit</span>
            <strong className="tabular">{prCount}</strong>
          </div>
        </div>

        {summary.prs.length > 0 ? (
          <section className="summary-prs" aria-labelledby="summary-prs-title">
            <h3 id="summary-prs-title">Personal records</h3>
            <ul>
              {summary.prs.map((pr) => (
                <li className="summary-pr-row" key={pr.exerciseName}>
                  <strong>{pr.exerciseName}</strong>
                  <div className="summary-pr-lines">
                    {pr.weightPr && (
                      <p>
                        <PrBadge label="Weight PR" />
                        <span className="tabular">
                          {formatWeightPair(pr.weightPr.weightKg, pr.weightPr.reps, unit)}
                        </span>
                      </p>
                    )}
                    {pr.volumePr && (
                      <p>
                        <PrBadge label="Volume PR" />
                        <span className="tabular">
                          {formatWeightPair(pr.volumePr.weightKg, pr.volumePr.reps, unit)} ·{' '}
                          {formatVolume(pr.volumePr.volumeKg, unit)}
                        </span>
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <p className="summary-empty">
            No PRs this session. Every logged set still counts toward your volume and streak.
          </p>
        )}

        <button type="button" className="btn btn-primary summary-done" onClick={onClose}>
          <Check size={18} strokeWidth={2.6} aria-hidden="true" />
          Done
        </button>
      </div>
    </dialog>
  );
}

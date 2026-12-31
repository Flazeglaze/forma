import { Clock, Dumbbell, Flame, HeartPulse, MapPin, Trash2 } from 'lucide-react';
import type { Workout } from '../types';
import { formatDuration, formatShortDate } from '../lib/date';
import { formatDecimal, formatInt } from '../lib/format';
import { strengthSummary } from '../lib/metrics';
import { WORKOUT_META } from './workoutMeta';

interface WorkoutRowProps {
  workout: Workout;
  compact?: boolean;
  onDelete?: (workout: Workout) => void;
}

export function WorkoutRow({ workout, compact = false, onDelete }: WorkoutRowProps) {
  const meta = WORKOUT_META[workout.type];
  const Icon = meta.icon;

  return (
    <li className={`workout-row ${compact ? 'is-compact' : ''}`}>
      <span
        className="workout-icon"
        style={{ backgroundColor: meta.tint, color: meta.color }}
        aria-hidden="true"
      >
        <Icon size={20} strokeWidth={2.2} />
      </span>

      <div className="workout-main">
        <h3>{workout.title}</h3>
        <p>
          <span>{formatShortDate(workout.date)}</span>
          <span className="row-dot" aria-hidden="true" />
          <span>{workout.type}</span>
        </p>
      </div>

      <div className="workout-meta">
        <span className="meta-chip">
          <Clock size={13} aria-hidden="true" />
          {formatDuration(workout.durationMin)}
        </span>
        {!compact && (
          <span className="meta-chip">
            <Flame size={13} aria-hidden="true" />
            {formatInt(workout.calories)} kcal
          </span>
        )}
        {workout.distanceKm ? (
          <span className="meta-chip">
            <MapPin size={13} aria-hidden="true" />
            {formatDecimal(workout.distanceKm)} km
          </span>
        ) : workout.exercises && workout.exercises.length > 0 ? (
          <span className="meta-chip">
            <Dumbbell size={13} aria-hidden="true" />
            {compact
              ? `${workout.exercises.length} ${workout.exercises.length === 1 ? 'lift' : 'lifts'}`
              : strengthSummary(workout.exercises)}
          </span>
        ) : null}
        {!compact && workout.avgHr ? (
          <span className="meta-chip">
            <HeartPulse size={13} aria-hidden="true" />
            {workout.avgHr} bpm
          </span>
        ) : null}
      </div>

      {onDelete && !compact && (
        <button
          type="button"
          className="icon-btn row-delete"
          onClick={() => onDelete(workout)}
          aria-label={`Delete ${workout.title}`}
          title="Delete workout"
        >
          <Trash2 size={17} aria-hidden="true" />
        </button>
      )}
    </li>
  );
}

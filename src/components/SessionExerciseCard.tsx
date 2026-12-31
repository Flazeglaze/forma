import { Check, History, Plus, Tag, Trophy, X } from 'lucide-react';
import type { SessionExercise, SetTag, WeightUnit } from '../types';
import {
  evaluateSessionPrs,
  formatRest,
  repRangeLabel,
  type ExerciseHistory,
} from '../lib/training';
import {
  formatWeight,
  formatWeightNumber,
  formatWeightPair,
  kgToDisplayWeight,
} from '../lib/units';
import { PrBadge } from './PrBadge';

const TAG_SLUG: Record<SetTag, string> = {
  'Warm-up': 'warmup',
  Working: 'working',
  'Drop Set': 'dropset',
  Failure: 'failure',
};

export function tagSlug(tag: SetTag): string {
  return TAG_SLUG[tag] ?? 'working';
}

interface SessionExerciseCardProps {
  exercise: SessionExercise;
  history: ExerciseHistory;
  unit: WeightUnit;
  errors: Record<string, string>;
  onOpenPicker: (exerciseId: string, setId: string, field: 'weight' | 'reps') => void;
  onOpenTag: (exerciseId: string, setId: string) => void;
  onToggleSet: (exerciseId: string, setId: string) => void;
  onAddSet: (exerciseId: string) => void;
  onRemove: (exercise: SessionExercise) => void;
}

/** Glass card for one exercise in the active session: history, set rows, tags and PRs. */
export function SessionExerciseCard({
  exercise,
  history,
  unit,
  errors,
  onOpenPicker,
  onOpenTag,
  onToggleSet,
  onAddSet,
  onRemove,
}: SessionExerciseCardProps) {
  const prs = evaluateSessionPrs(exercise.sets, history);

  return (
    <article className="glass-card exercise-card">
      <header className="exercise-head">
        <div>
          <h3>{exercise.name}</h3>
          <p className="exercise-meta">
            <span className="pill">{exercise.muscleGroup}</span>
            <span>
              Target {exercise.targetSets} × {repRangeLabel(exercise.repMin, exercise.repMax)} ·{' '}
              {formatRest(exercise.restSec)}
            </span>
          </p>
        </div>
        <button
          type="button"
          className="icon-btn ghost danger"
          onClick={() => onRemove(exercise)}
          aria-label={`Remove ${exercise.name} from session`}
        >
          <X size={17} aria-hidden="true" />
        </button>
      </header>

      <div className="exercise-ref level2">
        <div className="exercise-ref-row">
          <span className="exercise-ref-label">
            <History size={12} aria-hidden="true" />
            Last
          </span>
          <span className="exercise-ref-value">
            {history.lastSets.length > 0
              ? history.lastSets
                  .map(
                    (set) =>
                      `${formatWeightNumber(kgToDisplayWeight(set.weightKg, unit))}×${set.reps}`,
                  )
                  .join(' · ')
              : 'First time logging this exercise'}
          </span>
        </div>
        <div className="exercise-ref-row">
          <span className="exercise-ref-label">
            <Trophy size={12} aria-hidden="true" />
            Best
          </span>
          <span className="exercise-ref-value">
            {history.bestWeightSet
              ? formatWeightPair(history.bestWeightSet.weightKg, history.bestWeightSet.reps, unit)
              : 'No record yet'}
          </span>
        </div>
      </div>

      <div className="set-table">
        <div className="set-header" aria-hidden="true">
          <span>Set</span>
          <span>Prev</span>
          <span>{unit}</span>
          <span>Reps</span>
          <span className="set-header-check">
            <Check size={13} strokeWidth={2.6} />
          </span>
        </div>

        {exercise.sets.map((set, index) => {
          const previous = history.lastSets[index];
          const tag = set.tag ?? 'Working';
          const pr = prs.flags[set.id];
          const error = errors[set.id];
          const setNumber = index + 1;
          const previousText = previous
            ? `${formatWeightNumber(kgToDisplayWeight(previous.weightKg, unit))}×${previous.reps}`
            : null;

          return (
            <div className={`set-block${set.done ? ' is-done' : ''}`} key={set.id}>
              <div className="level2 set-row">
                <span className="set-index" aria-hidden="true">
                  {setNumber}
                </span>

                <span className="set-prev">
                  {previous && previousText ? (
                    <>
                      <span aria-hidden="true">{previousText}</span>
                      <span className="sr-only">
                        Previous: {formatWeightPair(previous.weightKg, previous.reps, unit)}
                      </span>
                    </>
                  ) : (
                    <span className="set-prev-empty" aria-hidden="true">
                      —
                    </span>
                  )}
                </span>

                <button
                  type="button"
                  className="set-cell"
                  disabled={set.done}
                  onClick={() => onOpenPicker(exercise.id, set.id, 'weight')}
                  aria-label={`Set ${setNumber} weight for ${exercise.name}: ${
                    set.weightKg !== null ? formatWeight(set.weightKg, unit) : 'not set'
                  }. Open weight wheel.`}
                >
                  {set.weightKg !== null ? (
                    <span className="set-cell-value">
                      {formatWeightNumber(kgToDisplayWeight(set.weightKg, unit))}
                    </span>
                  ) : (
                    <span className="set-cell-empty" aria-hidden="true">
                      —
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="set-cell"
                  disabled={set.done}
                  onClick={() => onOpenPicker(exercise.id, set.id, 'reps')}
                  aria-label={`Set ${setNumber} reps for ${exercise.name}: ${
                    set.reps !== null ? set.reps : 'not set'
                  }. Open reps wheel.`}
                >
                  {set.reps !== null ? (
                    <span className="set-cell-value">{set.reps}</span>
                  ) : (
                    <span className="set-cell-empty" aria-hidden="true">
                      —
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className={`set-check${set.done ? ' is-done' : ''}`}
                  aria-pressed={set.done}
                  aria-label={
                    set.done
                      ? `Mark set ${setNumber} of ${exercise.name} as not done`
                      : `Complete set ${setNumber} of ${exercise.name}`
                  }
                  onClick={() => onToggleSet(exercise.id, set.id)}
                >
                  {set.done && <Check size={18} strokeWidth={3} aria-hidden="true" />}
                </button>
              </div>

              <div className="set-meta">
                <button
                  type="button"
                  className="set-tag-btn"
                  onClick={() => onOpenTag(exercise.id, set.id)}
                  aria-label={`Set ${setNumber} tag for ${exercise.name}: ${tag}. Change tag.`}
                >
                  <span className={`tag-pill tag-${tagSlug(tag)}`}>
                    <Tag size={11} aria-hidden="true" />
                    {tag}
                  </span>
                </button>

                {(pr?.weight || pr?.volume) && (
                  <span className="set-prs">
                    {pr.weight && <PrBadge label="Weight PR" />}
                    {pr.volume && <PrBadge label="Volume PR" />}
                  </span>
                )}
              </div>

              {error && (
                <p className="form-error set-error" role="alert">
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <button type="button" className="text-btn add-set-btn" onClick={() => onAddSet(exercise.id)}>
        <Plus size={15} aria-hidden="true" />
        Add set
      </button>
    </article>
  );
}

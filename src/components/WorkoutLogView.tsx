import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarRange,
  Check,
  Dumbbell,
  Play,
  Plus,
  Tag,
  Timer,
  Trash2,
} from 'lucide-react';
import type {
  ActiveSession,
  AppState,
  Routine,
  SessionExercise,
  SessionSet,
  SetTag,
  WeightUnit,
} from '../types';
import { formatLongDate } from '../lib/date';
import { formatInt } from '../lib/format';
import {
  SET_TAGS,
  addExerciseToSession,
  createEmptySet,
  formatClock,
  getExerciseHistory,
  repRangeLabel,
  routineMuscles,
  routineSetCount,
  sessionStats,
  weekdayKeyFor,
  type ExerciseHistory,
} from '../lib/training';
import {
  REPS_MAX,
  REPS_MIN,
  clampDisplayWeight,
  clampReps,
  convertVolumeKg,
  displayWeightToKg,
  kgToDisplayWeight,
} from '../lib/units';
import { ExerciseBrowser } from './ExerciseBrowser';
import { SessionExerciseCard, tagSlug } from './SessionExerciseCard';
import { SetValueSheet } from './SetValueSheet';
import { Sheet } from './Sheet';

interface WorkoutLogViewProps {
  state: AppState;
  today: string;
  unit: WeightUnit;
  onChangeUnit: (unit: WeightUnit) => void;
  onStartRoutine: (routine: Routine) => void;
  onStartEmpty: () => void;
  onUpdateSession: (session: ActiveSession) => void;
  onFinishSession: () => void;
  onDiscardSession: () => void;
  onOpenPlanner: () => void;
}

interface RestState {
  endsAt: number;
  total: number;
  label: string;
}

type PickerField = 'weight' | 'reps';

interface PickerTarget {
  exerciseId: string;
  setId: string;
  field: PickerField;
  exerciseName: string;
  setNumber: number;
  initialValue: number;
}

interface TagTarget {
  exerciseId: string;
  setId: string;
  exerciseName: string;
  setNumber: number;
}

const TAG_HINTS: Record<SetTag, string> = {
  'Warm-up': 'Light prep set. Never counts for a PR.',
  Working: 'Main working set. Counts for PRs.',
  'Drop Set': 'Reduced weight right after a harder set.',
  Failure: 'Push the set to muscular failure.',
};

function startedTimeLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function WorkoutLogView({
  state,
  today,
  unit,
  onChangeUnit,
  onStartRoutine,
  onStartEmpty,
  onUpdateSession,
  onFinishSession,
  onDiscardSession,
  onOpenPlanner,
}: WorkoutLogViewProps) {
  const session = state.activeSession;
  const hasSession = session !== null;
  const sessionId = session?.id;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [rest, setRest] = useState<RestState | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [exercisePickerOpen, setExercisePickerOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const [tagTarget, setTagTarget] = useState<TagTarget | null>(null);

  useEffect(() => {
    if (!hasSession) {
      setRest(null);
      setRowErrors({});
      setExercisePickerOpen(false);
      setPickerTarget(null);
      setTagTarget(null);
      return;
    }
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [hasSession, sessionId]);

  const exerciseHistories = useMemo(() => {
    const map = new Map<string, ExerciseHistory>();
    if (!session) return map;
    for (const exercise of session.exercises) {
      if (!map.has(exercise.name)) {
        map.set(exercise.name, getExerciseHistory(state.workouts, exercise.name));
      }
    }
    return map;
  }, [session, state.workouts]);

  const todayKey = weekdayKeyFor(today);
  const scheduledRoutine =
    state.routines.find((routine) => routine.id === state.schedule[todayKey]) ?? null;
  const otherRoutines = state.routines.filter(
    (routine) => routine.id !== scheduledRoutine?.id,
  );

  if (!session) {
    return (
      <div className="view log-view">
        <header className="page-head">
          <h1 className="display-title">Workout Log</h1>
          <p className="page-subtitle">Start today&apos;s session or pick a routine.</p>
        </header>

        <div className="log-stack">
          <section className="glass-card today-plan-card" aria-labelledby="today-plan-title">
            <h2 id="today-plan-title" className="card-title">
              {scheduledRoutine ? 'Today’s routine' : 'Today’s plan'}
            </h2>
            <p className="card-sub">
              {scheduledRoutine
                ? `${routineSetCount(scheduledRoutine)} target sets · ${routineMuscles(scheduledRoutine).join(' / ')}`
                : state.routines.length > 0
                  ? 'No routine is scheduled for today. Pick one below or start an empty workout.'
                  : 'No routines yet. Start an empty workout now, or build a routine in Planner.'}
            </p>

            {scheduledRoutine && (
              <div className="today-plan-detail level2">
                <strong>{scheduledRoutine.name}</strong>
                <p>
                  {scheduledRoutine.exercises
                    .map(
                      (exercise) =>
                        `${exercise.name} ${exercise.targetSets}×${repRangeLabel(exercise.repMin, exercise.repMax)}`,
                    )
                    .join(' · ')}
                </p>
              </div>
            )}

            <div className="today-plan-actions">
              {scheduledRoutine && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onStartRoutine(scheduledRoutine)}
                >
                  <Play size={17} fill="currentColor" aria-hidden="true" />
                  Start {scheduledRoutine.name}
                </button>
              )}
              <button
                type="button"
                className={scheduledRoutine ? 'btn btn-secondary' : 'btn btn-primary'}
                onClick={onStartEmpty}
              >
                <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
                Start empty workout
              </button>
              {state.routines.length === 0 && (
                <button type="button" className="btn btn-secondary" onClick={onOpenPlanner}>
                  <CalendarRange size={17} aria-hidden="true" />
                  Build a routine
                </button>
              )}
            </div>
          </section>

          {otherRoutines.length > 0 && (
            <section className="glass-card routine-quick-card" aria-labelledby="quick-start-title">
              <header className="card-head">
                <div>
                  <h2 id="quick-start-title" className="card-title">
                    Start a routine
                  </h2>
                  <p className="card-sub">Choose any routine, even if it is not on today’s schedule.</p>
                </div>
              </header>
              <ul className="quick-routine-list">
                {otherRoutines.map((routine) => (
                  <li className="level2 quick-routine-row" key={routine.id}>
                    <div className="quick-routine-info">
                      <strong>{routine.name}</strong>
                      <span>
                        {routine.exercises.length}{' '}
                        {routine.exercises.length === 1 ? 'exercise' : 'exercises'} ·{' '}
                        {routineSetCount(routine)} sets
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onStartRoutine(routine)}
                      aria-label={`Start ${routine.name}`}
                    >
                      <Play size={14} fill="currentColor" aria-hidden="true" />
                      Start
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    );
  }

  const active = session;
  const stats = sessionStats(active);
  const startedMs = new Date(active.startedAt).getTime();
  const elapsedSeconds = Number.isFinite(startedMs)
    ? Math.max(0, (nowMs - startedMs) / 1000)
    : 0;
  const restRemaining = rest ? Math.max(0, Math.ceil((rest.endsAt - nowMs) / 1000)) : 0;
  const progressRatio =
    stats.totalSets > 0 ? Math.min(1, stats.doneSets / stats.totalSets) : 0;
  const restDone = rest !== null && restRemaining <= 0;
  const startedLabel = startedTimeLabel(active.startedAt);
  const sessionVolume = formatInt(Math.round(convertVolumeKg(stats.volumeKg, unit)));

  const tagSheetFound = tagTarget ? findSet(tagTarget.exerciseId, tagTarget.setId) : null;
  const tagSheetSet = tagSheetFound?.set ?? null;

  function findSet(
    exerciseId: string,
    setId: string,
  ): { exercise: SessionExercise; set: SessionSet; index: number } | null {
    for (const exercise of active.exercises) {
      if (exercise.id !== exerciseId) continue;
      const index = exercise.sets.findIndex((item) => item.id === setId);
      if (index < 0) continue;
      return { exercise, set: exercise.sets[index], index };
    }
    return null;
  }

  function clearRowError(setId: string) {
    setRowErrors((previous) => {
      if (!(setId in previous)) return previous;
      const next = { ...previous };
      delete next[setId];
      return next;
    });
  }

  function updateSet(exerciseId: string, setId: string, patch: Partial<SessionSet>) {
    clearRowError(setId);
    onUpdateSession({
      ...active,
      exercises: active.exercises.map((exercise) =>
        exercise.id !== exerciseId
          ? exercise
          : {
              ...exercise,
              sets: exercise.sets.map((set) =>
                set.id === setId ? { ...set, ...patch } : set,
              ),
            },
      ),
    });
  }

  function openPicker(exerciseId: string, setId: string, field: PickerField) {
    const found = findSet(exerciseId, setId);
    if (!found) return;
    const { exercise, set, index } = found;
    const history = exerciseHistories.get(exercise.name) ?? {
      lastSets: [],
      bestWeightSet: null,
      bestVolumeSet: null,
    };
    const previous = history.lastSets[index];
    const earlierSets = exercise.sets.slice(0, index).reverse();
    let initialValue: number;

    if (field === 'weight') {
      if (set.weightKg !== null) {
        initialValue = kgToDisplayWeight(set.weightKg, unit);
      } else if (previous) {
        initialValue = kgToDisplayWeight(previous.weightKg, unit);
      } else {
        const earlier = earlierSets.find((item) => item.weightKg !== null);
        initialValue =
          earlier && earlier.weightKg !== null ? kgToDisplayWeight(earlier.weightKg, unit) : 0;
      }
      initialValue = clampDisplayWeight(initialValue, unit);
    } else if (set.reps !== null) {
      initialValue = clampReps(set.reps);
    } else if (previous) {
      initialValue = clampReps(previous.reps);
    } else {
      const earlier = earlierSets.find((item) => item.reps !== null);
      initialValue = earlier && earlier.reps !== null ? clampReps(earlier.reps) : clampReps(exercise.repMin);
    }

    setPickerTarget({
      exerciseId,
      setId,
      field,
      exerciseName: exercise.name,
      setNumber: index + 1,
      initialValue,
    });
  }

  function handlePickerConfirm(value: number) {
    if (!pickerTarget) return;
    const patch: Partial<SessionSet> =
      pickerTarget.field === 'weight'
        ? { weightKg: displayWeightToKg(value, unit) }
        : { reps: value };
    updateSet(pickerTarget.exerciseId, pickerTarget.setId, patch);
    setPickerTarget(null);
  }

  function handlePickerClear() {
    if (!pickerTarget) return;
    const patch: Partial<SessionSet> =
      pickerTarget.field === 'weight' ? { weightKg: null } : { reps: null };
    updateSet(pickerTarget.exerciseId, pickerTarget.setId, patch);
    setPickerTarget(null);
  }

  function openTag(exerciseId: string, setId: string) {
    const found = findSet(exerciseId, setId);
    if (!found) return;
    setTagTarget({
      exerciseId,
      setId,
      exerciseName: found.exercise.name,
      setNumber: found.index + 1,
    });
  }

  function applyTag(tag: SetTag) {
    if (!tagTarget) return;
    updateSet(tagTarget.exerciseId, tagTarget.setId, { tag });
    setTagTarget(null);
  }

  function toggleSet(exerciseId: string, setId: string) {
    const found = findSet(exerciseId, setId);
    if (!found) return;
    const { exercise, set } = found;

    if (set.done) {
      updateSet(exercise.id, set.id, { done: false });
      return;
    }

    const reps = set.reps;
    if (
      reps === null ||
      !Number.isFinite(reps) ||
      !Number.isInteger(reps) ||
      reps < REPS_MIN ||
      reps > REPS_MAX
    ) {
      setRowErrors((previous) => ({
        ...previous,
        [set.id]: 'Choose reps with the reps wheel, then check the set again.',
      }));
      return;
    }

    if (
      set.weightKg !== null &&
      (!Number.isFinite(set.weightKg) || set.weightKg < 0 || set.weightKg > 1000)
    ) {
      setRowErrors((previous) => ({
        ...previous,
        [set.id]: 'Pick a weight from 0 to 300 kg.',
      }));
      return;
    }

    const weightKg = set.weightKg ?? 0;
    updateSet(exercise.id, set.id, { done: true, weightKg });

    if (exercise.restSec > 0) {
      const start = Date.now();
      setNowMs(start);
      setRest({
        endsAt: start + exercise.restSec * 1000,
        total: exercise.restSec,
        label: exercise.name,
      });
    }
  }

  function addSet(exerciseId: string) {
    onUpdateSession({
      ...active,
      exercises: active.exercises.map((exercise) =>
        exercise.id === exerciseId
          ? { ...exercise, sets: [...exercise.sets, createEmptySet()] }
          : exercise,
      ),
    });
  }

  function removeExercise(exercise: SessionExercise) {
    const hasData = exercise.sets.some(
      (set) => set.done || set.weightKg !== null || set.reps !== null,
    );
    if (
      hasData &&
      !window.confirm(`Remove ${exercise.name} and its logged sets from this session?`)
    ) {
      return;
    }
    onUpdateSession({
      ...active,
      exercises: active.exercises.filter((item) => item.id !== exercise.id),
    });
  }

  function adjustRest(deltaSec: number) {
    if (!rest) return;
    const current = Date.now();
    const expired = rest.endsAt <= current;
    // A finished timer has nothing left to subtract. Only +15s can revive it.
    if (expired && deltaSec <= 0) return;
    const base = expired ? current : rest.endsAt;
    setRest({
      ...rest,
      endsAt: Math.max(current, base + deltaSec * 1000),
      // A revived timer starts a fresh full bar instead of a tiny slice of the old total.
      total: expired ? Math.max(1, deltaSec) : Math.max(1, rest.total + deltaSec),
    });
    setNowMs(current);
  }

  return (
    <div className="view log-view">
      <header className="page-head">
        <h1 className="display-title">Workout Log</h1>
        <p className="page-subtitle">Log each set. Your session saves as you go.</p>
      </header>

      <div className="log-stack">
        <section className="glass-card session-card" aria-labelledby="session-title">
          <div className="session-top">
            <div className="session-title-wrap">
              <span className="status-pill is-live">
                <span className="live-dot" aria-hidden="true" />
                In progress
              </span>
              <h2 id="session-title" className="session-title">
                {active.title}
              </h2>
              <p className="session-sub">
                {formatLongDate(active.date)}
                {startedLabel ? ` · started ${startedLabel}` : ''}
              </p>
            </div>
            <button
              type="button"
              className="icon-btn ghost danger"
              onClick={onDiscardSession}
              aria-label="Discard workout"
              title="Discard workout"
            >
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="session-stats">
            <div className="session-stat">
              <span className="stat-label">Elapsed</span>
              <strong className="stat-value tabular">{formatClock(elapsedSeconds)}</strong>
            </div>
            <div className="session-stat">
              <span className="stat-label">Sets done</span>
              <strong className="stat-value tabular">
                {stats.doneSets}
                <small> / {stats.totalSets}</small>
              </strong>
            </div>
            <div className="session-stat">
              <span className="stat-label">Volume</span>
              <strong className="stat-value tabular">
                {sessionVolume}
                <small> {unit}</small>
              </strong>
            </div>
          </div>

          <div
            className="session-progress"
            role="progressbar"
            aria-label="Session sets completed"
            aria-valuemin={0}
            aria-valuemax={stats.totalSets}
            aria-valuenow={stats.doneSets}
          >
            <span style={{ transform: `scaleX(${progressRatio})` }} />
          </div>
        </section>

        <div className="session-exercises">
          {active.exercises.length === 0 ? (
            <section className="glass-card empty-block">
              <span className="empty-icon" aria-hidden="true">
                <Dumbbell size={22} />
              </span>
              <div>
                <strong>No exercises in this session</strong>
                <p>Add an exercise below to start logging sets, reps and weight.</p>
              </div>
            </section>
          ) : (
            active.exercises.map((exercise) => (
              <SessionExerciseCard
                key={exercise.id}
                exercise={exercise}
                history={
                  exerciseHistories.get(exercise.name) ?? {
                    lastSets: [],
                    bestWeightSet: null,
                    bestVolumeSet: null,
                  }
                }
                unit={unit}
                errors={rowErrors}
                onOpenPicker={openPicker}
                onOpenTag={openTag}
                onToggleSet={toggleSet}
                onAddSet={addSet}
                onRemove={removeExercise}
              />
            ))
          )}
        </div>

        <div className="session-add-area">
          {!exercisePickerOpen ? (
            <button
              type="button"
              className="add-exercise-btn"
              onClick={() => setExercisePickerOpen(true)}
            >
              <Plus size={18} aria-hidden="true" />
              Add exercise
            </button>
          ) : (
            <section className="glass-card picker-card" aria-labelledby="session-picker-title">
              <header className="card-head">
                <div>
                  <h2 id="session-picker-title" className="card-title">
                    Add exercise
                  </h2>
                  <p className="card-sub">
                    New exercises start with 3 sets, 8–12 reps and 90s rest. Tap Add to include one.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setExercisePickerOpen(false)}
                >
                  Done
                </button>
              </header>
              <ExerciseBrowser
                mode="picker"
                customExercises={state.customExercises}
                pickedNames={active.exercises.map((exercise) => exercise.name)}
                onPick={(exercise) => {
                  onUpdateSession(addExerciseToSession(active, exercise.name, exercise.muscleGroup));
                }}
              />
            </section>
          )}
        </div>

        <section className="glass-card finish-card">
          <div className="finish-copy">
            <strong>
              {stats.doneSets === 0
                ? 'Complete a set to finish'
                : `${stats.doneSets} ${stats.doneSets === 1 ? 'set' : 'sets'} ready to save`}
            </strong>
            <p>
              {stats.doneSets === 0
                ? 'Tick the check on a set after you pick its reps. Unfinished sets stay out of your history.'
                : 'Finishing saves this workout, its volume, any PRs and your streak to Dashboard.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary finish-btn"
            disabled={stats.doneSets === 0}
            onClick={onFinishSession}
          >
            <Check size={18} strokeWidth={2.5} aria-hidden="true" />
            Finish workout
          </button>
        </section>
      </div>

      {rest &&
        createPortal(
          <div
            className={`rest-timer ${restDone ? 'is-done' : ''}`}
            role="status"
            aria-live={restDone ? 'polite' : 'off'}
          >
            <div className="rest-timer-main">
              <span className="rest-icon" aria-hidden="true">
                <Timer size={18} />
              </span>
              <div className="rest-copy">
                <span className="rest-label">
                  {restDone ? 'Rest done' : `Rest · ${rest.label}`}
                </span>
                <strong className="rest-time tabular">{formatClock(restRemaining)}</strong>
              </div>
            </div>
            <div className="rest-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => adjustRest(-15)}
                aria-label="Subtract 15 seconds"
                disabled={restDone}
              >
                −15s
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => adjustRest(15)}
                aria-label="Add 15 seconds"
              >
                +15s
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setRest(null)}
              >
                {restDone ? 'Done' : 'Skip'}
              </button>
            </div>
            {!restDone && (
              <div className="rest-progress" aria-hidden="true">
                <span
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, restRemaining / rest.total))})`,
                  }}
                />
              </div>
            )}
          </div>,
          document.body,
        )}

      {pickerTarget && (
        <SetValueSheet
          key={`${pickerTarget.setId}-${pickerTarget.field}`}
          field={pickerTarget.field}
          exerciseName={pickerTarget.exerciseName}
          setNumber={pickerTarget.setNumber}
          unit={unit}
          initialValue={pickerTarget.initialValue}
          onUnitChange={onChangeUnit}
          onClose={() => setPickerTarget(null)}
          onClear={handlePickerClear}
          onConfirm={handlePickerConfirm}
        />
      )}

      {tagTarget && tagSheetSet && (
        <Sheet
          open
          title="Set tag"
          subtitle={`Set ${tagTarget.setNumber} · ${tagTarget.exerciseName}`}
          onClose={() => setTagTarget(null)}
          panelClassName="is-compact"
          footer={
            <button type="button" className="btn btn-secondary" onClick={() => setTagTarget(null)}>
              Cancel
            </button>
          }
        >
          <ul className="tag-options">
            {SET_TAGS.map((tag) => {
              const activeTag = (tagSheetSet.tag ?? 'Working') === tag;
              return (
                <li key={tag}>
                  <button
                    type="button"
                    className={`tag-option${activeTag ? ' is-active' : ''}`}
                    aria-pressed={activeTag}
                    onClick={() => applyTag(tag)}
                  >
                    <span className={`tag-pill tag-${tagSlug(tag)}`}>
                      <Tag size={11} aria-hidden="true" />
                      {tag}
                    </span>
                    <span className="tag-option-copy">{TAG_HINTS[tag]}</span>
                    {activeTag && (
                      <Check
                        size={17}
                        strokeWidth={2.6}
                        aria-hidden="true"
                        className="tag-option-check"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}
    </div>
  );
}

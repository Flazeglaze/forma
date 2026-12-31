import { MUSCLE_GROUPS } from '../catalog';
import type {
  ActiveSession,
  CustomExercise,
  MuscleGroup,
  Routine,
  RoutineExercise,
  SessionExercise,
  SessionSet,
  SetTag,
  StrengthExercise,
  StrengthSetLog,
  WeekdayKey,
  WeeklySchedule,
  WeightUnit,
  Workout,
  WorkoutSummary,
  WorkoutSummaryPr,
} from '../types';
import { convertVolumeKg } from './units';
import {
  addDays,
  mondayOf,
  todayIso,
  weekdayIndex,
} from './date';
import { calculateE1rm } from './metrics';

export interface WeekdayDefinition {
  key: WeekdayKey;
  label: string;
  short: string;
  letter: string;
}

export const WEEKDAYS: WeekdayDefinition[] = [
  { key: 'mon', label: 'Monday', short: 'Mon', letter: 'M' },
  { key: 'tue', label: 'Tuesday', short: 'Tue', letter: 'T' },
  { key: 'wed', label: 'Wednesday', short: 'Wed', letter: 'W' },
  { key: 'thu', label: 'Thursday', short: 'Thu', letter: 'T' },
  { key: 'fri', label: 'Friday', short: 'Fri', letter: 'F' },
  { key: 'sat', label: 'Saturday', short: 'Sat', letter: 'S' },
  { key: 'sun', label: 'Sunday', short: 'Sun', letter: 'S' },
];

export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptySchedule(): WeeklySchedule {
  return {
    mon: null,
    tue: null,
    wed: null,
    thu: null,
    fri: null,
    sat: null,
    sun: null,
  };
}

export function normalizeSchedule(value: unknown): WeeklySchedule {
  const schedule = createEmptySchedule();
  if (!value || typeof value !== 'object') return schedule;
  const source = value as Partial<Record<WeekdayKey, unknown>>;
  for (const day of WEEKDAYS) {
    const assigned = source[day.key];
    schedule[day.key] = typeof assigned === 'string' && assigned.length > 0 ? assigned : null;
  }
  return schedule;
}

export function weekdayKeyFor(dateIso: string): WeekdayKey {
  return WEEKDAYS[weekdayIndex(dateIso)].key;
}

export function weekdayLabelFor(dateIso: string): string {
  return WEEKDAYS[weekdayIndex(dateIso)].label;
}

export function repRangeLabel(repMin: number, repMax: number): string {
  return repMin === repMax ? `${repMin}` : `${repMin}–${repMax}`;
}

export function formatRest(seconds: number): string {
  if (seconds <= 0) return 'No rest';
  return `${seconds}s rest`;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatVolume(kg: number, unit: WeightUnit = 'kg'): string {
  const value = convertVolumeKg(Math.max(0, kg), unit);
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(value))} ${unit}`;
}

export function routineSetCount(routine: Routine): number {
  return routine.exercises.reduce((total, exercise) => total + exercise.targetSets, 0);
}

export function routineMuscles(routine: Routine): MuscleGroup[] {
  const seen = new Set<MuscleGroup>();
  const groups: MuscleGroup[] = [];
  for (const exercise of routine.exercises) {
    if (!seen.has(exercise.muscleGroup)) {
      seen.add(exercise.muscleGroup);
      groups.push(exercise.muscleGroup);
    }
  }
  return groups;
}

export function createRoutineExercise(
  name: string,
  muscleGroup: MuscleGroup,
  defaults: Partial<Pick<RoutineExercise, 'targetSets' | 'repMin' | 'repMax' | 'restSec'>> = {},
): RoutineExercise {
  return {
    id: uid('re'),
    name,
    muscleGroup,
    targetSets: defaults.targetSets ?? 3,
    repMin: defaults.repMin ?? 8,
    repMax: defaults.repMax ?? 12,
    restSec: defaults.restSec ?? 90,
  };
}

export function createEmptySet(): SessionSet {
  return { id: uid('set'), weightKg: null, reps: null, done: false, tag: 'Working' };
}

export function createSessionFromRoutine(
  routine: Routine,
  dateIso: string = todayIso(),
  nowIso: string = new Date().toISOString(),
): ActiveSession {
  return {
    id: uid('session'),
    routineId: routine.id,
    title: routine.name,
    date: dateIso,
    startedAt: nowIso,
    exercises: routine.exercises.map((exercise) => ({
      id: uid('se'),
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      targetSets: exercise.targetSets,
      repMin: exercise.repMin,
      repMax: exercise.repMax,
      restSec: exercise.restSec,
      sets: Array.from({ length: exercise.targetSets }, () => createEmptySet()),
    })),
  };
}

export function createEmptySession(
  dateIso: string = todayIso(),
  nowIso: string = new Date().toISOString(),
): ActiveSession {
  return {
    id: uid('session'),
    routineId: null,
    title: 'Quick workout',
    date: dateIso,
    startedAt: nowIso,
    exercises: [],
  };
}

export function addExerciseToSession(
  session: ActiveSession,
  name: string,
  muscleGroup: MuscleGroup,
): ActiveSession {
  const defaults = createRoutineExercise(name, muscleGroup);
  const exercise: SessionExercise = {
    id: uid('se'),
    name: defaults.name,
    muscleGroup: defaults.muscleGroup,
    targetSets: defaults.targetSets,
    repMin: defaults.repMin,
    repMax: defaults.repMax,
    restSec: defaults.restSec,
    sets: Array.from({ length: defaults.targetSets }, () => createEmptySet()),
  };
  return { ...session, exercises: [...session.exercises, exercise] };
}

function completedSetsForExercise(exercise: SessionExercise): StrengthSetLog[] {
  return exercise.sets
    .filter(
      (set) =>
        set.done &&
        set.reps !== null &&
        Number.isFinite(set.reps) &&
        set.reps > 0,
    )
    .map((set) => ({
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      weightKg:
        set.weightKg !== null && Number.isFinite(set.weightKg) && set.weightKg > 0
          ? set.weightKg
          : 0,
      reps: set.reps as number,
      tag: set.tag ?? 'Working',
    }));
}

export function sessionStats(session: ActiveSession): {
  totalSets: number;
  doneSets: number;
  volumeKg: number;
} {
  let totalSets = 0;
  let doneSets = 0;
  let volumeKg = 0;
  for (const exercise of session.exercises) {
    totalSets += exercise.sets.length;
    for (const set of completedSetsForExercise(exercise)) {
      doneSets += 1;
      volumeKg += set.weightKg * set.reps;
    }
  }
  return { totalSets, doneSets, volumeKg };
}

/**
 * Converts a finished session into a saved Workout. Every completed set lands
 * in `sets` for exact volume totals, while the best set per exercise fills the
 * legacy `exercises` field for old records and charts.
 */
export function finishSession(
  session: ActiveSession,
  finishedAtMs: number = Date.now(),
): { workout: Workout; setsCount: number; volumeKg: number } | null {
  const allSets: StrengthSetLog[] = [];
  const exercises: StrengthExercise[] = [];

  for (const exercise of session.exercises) {
    const sets = completedSetsForExercise(exercise);
    if (sets.length === 0) continue;
    allSets.push(...sets);

    let best = sets[0];
    let bestScore = calculateE1rm(best.weightKg, best.reps);
    for (const candidate of sets.slice(1)) {
      const score = calculateE1rm(candidate.weightKg, candidate.reps);
      if (
        score > bestScore + 0.001 ||
        (Math.abs(score - bestScore) <= 0.001 && candidate.reps > best.reps)
      ) {
        best = candidate;
        bestScore = score;
      }
    }
    exercises.push({
      name: best.name,
      muscleGroup: best.muscleGroup,
      weightKg: best.weightKg,
      reps: best.reps,
    });
  }

  if (allSets.length === 0) return null;

  const startedMs = new Date(session.startedAt).getTime();
  const elapsedMs = Number.isFinite(startedMs) ? Math.max(0, finishedAtMs - startedMs) : 0;
  const durationMin = Math.max(1, Math.round(elapsedMs / 60_000));
  const volumeKg = allSets.reduce((total, set) => total + set.weightKg * set.reps, 0);

  const workout: Workout = {
    id: uid('workout'),
    type: 'Strength',
    title: session.title.trim() || 'Strength session',
    date: session.date,
    durationMin,
    calories: 0,
    exercises,
    sets: allSets,
    createdAt: new Date(finishedAtMs).toISOString(),
  };

  return { workout, setsCount: allSets.length, volumeKg };
}

export function workoutStrengthSets(workout: Workout): StrengthSetLog[] {
  if (Array.isArray(workout.sets) && workout.sets.length > 0) return workout.sets;
  return (workout.exercises ?? []).map((exercise) => ({
    name: exercise.name,
    muscleGroup: exercise.muscleGroup,
    weightKg: exercise.weightKg,
    reps: exercise.reps,
  }));
}

export function workoutVolume(workout: Workout): number {
  return workoutStrengthSets(workout).reduce(
    (total, set) => total + set.weightKg * set.reps,
    0,
  );
}

export function workoutSetCount(workout: Workout): number {
  if (Array.isArray(workout.sets) && workout.sets.length > 0) return workout.sets.length;
  return workout.exercises?.length ?? 0;
}

export const SET_TAGS: SetTag[] = ['Warm-up', 'Working', 'Drop Set', 'Failure'];

export interface ExerciseHistory {
  /** Completed sets of this exercise from the most recent saved session, in order. */
  lastSets: StrengthSetLog[];
  /** Heaviest working set (no Warm-up, above 0 kg) in saved history. */
  bestWeightSet: StrengthSetLog | null;
  /** Highest single-set volume (weight × reps, no Warm-up) in saved history. */
  bestVolumeSet: StrengthSetLog | null;
}

function normalizeExerciseName(name: string): string {
  return name.trim().toLowerCase();
}

/** PRs count working weight only: warm-up sets and 0 kg sets never qualify. */
function isPrEligible(set: {
  weightKg: number | null;
  reps: number | null;
  tag?: SetTag;
}): boolean {
  const tag = set.tag ?? 'Working';
  return (
    tag !== 'Warm-up' &&
    set.weightKg !== null &&
    Number.isFinite(set.weightKg) &&
    set.weightKg > 0 &&
    set.reps !== null &&
    Number.isInteger(set.reps) &&
    set.reps >= 1
  );
}

/** Last session's sets for one exercise plus its all-time working bests. */
export function getExerciseHistory(workouts: Workout[], exerciseName: string): ExerciseHistory {
  const target = normalizeExerciseName(exerciseName);
  const newestFirst = [...workouts].sort(
    (a, b) =>
      b.date.localeCompare(a.date) || (b.createdAt ?? '').localeCompare(a.createdAt ?? ''),
  );

  let lastSets: StrengthSetLog[] | null = null;
  let bestWeightSet: StrengthSetLog | null = null;
  let bestVolumeSet: StrengthSetLog | null = null;
  let bestVolume = 0;

  for (const workout of newestFirst) {
    const exerciseSets = workoutStrengthSets(workout).filter(
      (set) => normalizeExerciseName(set.name) === target,
    );
    if (exerciseSets.length === 0) continue;
    if (lastSets === null) lastSets = exerciseSets;

    for (const set of exerciseSets) {
      if (!isPrEligible(set)) continue;
      const weight = set.weightKg as number;
      const reps = set.reps as number;
      if (
        bestWeightSet === null ||
        weight > bestWeightSet.weightKg + 1e-9 ||
        (Math.abs(weight - bestWeightSet.weightKg) <= 1e-9 && reps > bestWeightSet.reps)
      ) {
        bestWeightSet = set;
      }
      const volume = weight * reps;
      if (volume > bestVolume + 1e-9) {
        bestVolume = volume;
        bestVolumeSet = set;
      }
    }
  }

  return { lastSets: lastSets ?? [], bestWeightSet, bestVolumeSet };
}

export interface SetPrFlags {
  weight: boolean;
  volume: boolean;
}

export interface ExercisePrEvaluation {
  flags: Record<string, SetPrFlags>;
  /** Heaviest set of this session when it beats saved history. */
  weightPr: { weightKg: number; reps: number } | null;
  /** Highest single-set volume of this session when it beats saved history. */
  volumePr: { weightKg: number; reps: number; volumeKg: number } | null;
}

/**
 * Walks completed sets in order and flags each one that beats the running best
 * (saved history plus earlier sets in the same session). Warm-up and 0 kg sets
 * never count for a PR.
 */
export function evaluateSessionPrs(
  sets: SessionSet[],
  history: ExerciseHistory,
): ExercisePrEvaluation {
  let bestWeight = history.bestWeightSet?.weightKg ?? 0;
  let bestVolume = history.bestVolumeSet
    ? history.bestVolumeSet.weightKg * history.bestVolumeSet.reps
    : 0;

  const flags: Record<string, SetPrFlags> = {};
  let weightPr: ExercisePrEvaluation['weightPr'] = null;
  let volumePr: ExercisePrEvaluation['volumePr'] = null;

  for (const set of sets) {
    if (!set.done || !isPrEligible(set)) continue;
    const weightKg = set.weightKg as number;
    const reps = set.reps as number;
    const volumeKg = weightKg * reps;

    const weight = weightKg > bestWeight + 1e-9;
    const volume = volumeKg > bestVolume + 1e-9;
    flags[set.id] = { weight, volume };

    if (weight) {
      bestWeight = weightKg;
      weightPr = { weightKg, reps };
    }
    if (volume) {
      bestVolume = volumeKg;
      volumePr = { weightKg, reps, volumeKg };
    }
  }

  return { flags, weightPr, volumePr };
}

/**
 * Builds the post-workout summary from a finished workout and the workouts
 * saved before it. PRs compare working sets against saved history only.
 */
export function buildWorkoutSummary(workout: Workout, priorWorkouts: Workout[]): WorkoutSummary {
  const logs = workoutStrengthSets(workout);
  const order: string[] = [];
  const groups = new Map<string, StrengthSetLog[]>();

  for (const log of logs) {
    const key = normalizeExerciseName(log.name);
    const bucket = groups.get(key);
    if (bucket) {
      bucket.push(log);
    } else {
      groups.set(key, [log]);
      order.push(key);
    }
  }

  const prs: WorkoutSummaryPr[] = [];
  for (const key of order) {
    const sets = groups.get(key) as StrengthSetLog[];
    const history = getExerciseHistory(priorWorkouts, sets[0].name);
    const asSessionSets: SessionSet[] = sets.map((set, index) => ({
      id: `log-${index}`,
      weightKg: set.weightKg,
      reps: set.reps,
      done: true,
      tag: set.tag,
    }));
    const evaluation = evaluateSessionPrs(asSessionSets, history);
    if (!evaluation.weightPr && !evaluation.volumePr) continue;
    prs.push({
      exerciseName: sets[0].name,
      muscleGroup: sets[0].muscleGroup,
      weightPr: evaluation.weightPr,
      volumePr: evaluation.volumePr,
    });
  }

  return {
    title: workout.title,
    date: workout.date,
    durationMin: workout.durationMin,
    setsCount: logs.length,
    volumeKg: logs.reduce((total, set) => total + set.weightKg * set.reps, 0),
    prs,
  };
}

export function getWorkoutStreak(
  workouts: Workout[],
  today: string = todayIso(),
): { current: number; best: number; trainedToday: boolean } {
  const dates = [...new Set(workouts.map((workout) => workout.date))].sort();
  const dateSet = new Set(dates);
  const trainedToday = dateSet.has(today);

  let current = 0;
  let cursor = trainedToday ? today : addDays(today, -1);
  while (dateSet.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const date of dates) {
    if (previous && addDays(previous, 1) === date) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    previous = date;
  }

  return { current, best: Math.max(best, current), trainedToday };
}

export interface WeeklySummary {
  volumeKg: number;
  sets: number;
  sessions: number;
  previousVolumeKg: number;
  deltaPct: number | null;
}

export function getWeeklySummary(
  workouts: Workout[],
  today: string = todayIso(),
): WeeklySummary {
  const weekStart = mondayOf(today);
  const prevStart = addDays(weekStart, -7);
  const prevEnd = addDays(weekStart, -1);

  let volumeKg = 0;
  let sets = 0;
  let sessions = 0;
  let previousVolumeKg = 0;

  for (const workout of workouts) {
    if (workout.date >= weekStart && workout.date <= today) {
      sessions += 1;
      volumeKg += workoutVolume(workout);
      sets += workoutSetCount(workout);
    } else if (workout.date >= prevStart && workout.date <= prevEnd) {
      previousVolumeKg += workoutVolume(workout);
    }
  }

  const deltaPct =
    previousVolumeKg > 0
      ? Math.round(((volumeKg - previousVolumeKg) / previousVolumeKg) * 100)
      : null;

  return { volumeKg, sets, sessions, previousVolumeKg, deltaPct };
}

export interface MuscleVolumeRow {
  muscleGroup: MuscleGroup;
  volumeKg: number;
  sets: number;
}

export function getMuscleVolume(
  workouts: Workout[],
  fromIso: string,
  toIso: string,
): MuscleVolumeRow[] {
  const volume = new Map<MuscleGroup, number>(MUSCLE_GROUPS.map((group) => [group, 0]));
  const setsByGroup = new Map<MuscleGroup, number>(MUSCLE_GROUPS.map((group) => [group, 0]));

  for (const workout of workouts) {
    if (workout.date < fromIso || workout.date > toIso) continue;
    for (const set of workoutStrengthSets(workout)) {
      volume.set(set.muscleGroup, (volume.get(set.muscleGroup) ?? 0) + set.weightKg * set.reps);
      setsByGroup.set(set.muscleGroup, (setsByGroup.get(set.muscleGroup) ?? 0) + 1);
    }
  }

  return MUSCLE_GROUPS.map((muscleGroup) => ({
    muscleGroup,
    volumeKg: Math.round(volume.get(muscleGroup) ?? 0),
    sets: setsByGroup.get(muscleGroup) ?? 0,
  }));
}

export interface LibraryExercise {
  name: string;
  muscleGroup: MuscleGroup;
  isCustom: boolean;
  customId?: string;
}

export function searchExercises(
  builtIns: { name: string; muscleGroup: MuscleGroup }[],
  customExercises: CustomExercise[],
  query: string,
  muscle: MuscleGroup | 'All',
): LibraryExercise[] {
  const needle = query.trim().toLowerCase();
  const items: LibraryExercise[] = [
    ...builtIns.map((exercise) => ({
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      isCustom: false,
    })),
    ...customExercises.map((exercise) => ({
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      isCustom: true,
      customId: exercise.id,
    })),
  ];

  return items
    .filter((exercise) => muscle === 'All' || exercise.muscleGroup === muscle)
    .filter((exercise) => !needle || exercise.name.toLowerCase().includes(needle))
    .sort((a, b) => {
      const groupOrder =
        MUSCLE_GROUPS.indexOf(a.muscleGroup) - MUSCLE_GROUPS.indexOf(b.muscleGroup);
      if (groupOrder !== 0) return groupOrder;
      return a.name.localeCompare(b.name);
    });
}

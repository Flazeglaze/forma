import type {
  AppState,
  CustomExercise,
  DayMetrics,
  Goals,
  MuscleGroup,
  Routine,
  RoutineExercise,
  SetTag,
  StrengthExercise,
  StrengthSetLog,
  WeeklySchedule,
  WeightUnit,
  Workout,
  WorkoutPlan,
  WorkoutType,
  ZoneMinutes,
} from '../types';
import { MUSCLE_GROUPS, WORKOUT_TYPES } from '../catalog';
import { STATE_VERSION, createEmptyState, ensureDay } from '../data';
import { todayIso } from './date';
import {
  WEEKDAYS,
  createEmptySchedule,
  getExerciseHistory,
  workoutStrengthSets,
} from './training';

export const BACKUP_FORMAT = 'forma-backup';
export const BACKUP_FORMAT_VERSION = 1;

/** Everything in AppState except the transient in-progress session. */
export type BackupData = Omit<AppState, 'activeSession'>;

export interface PersonalRecord {
  exerciseName: string;
  muscleGroup: MuscleGroup;
  weight: { weightKg: number; reps: number } | null;
  volume: { weightKg: number; reps: number; volumeKg: number } | null;
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  formatVersion: number;
  app: string;
  exportedAt: string;
  data: BackupData;
  personalRecords: PersonalRecord[];
}

export interface ParsedBackup {
  fileName: string;
  exportedAt: string | null;
  data: BackupData;
  counts: {
    workouts: number;
    routines: number;
    customExercises: number;
    personalRecords: number;
  };
}

export type ParseBackupResult =
  | { ok: true; backup: ParsedBackup }
  | { ok: false; error: string };

export interface MergeCounts {
  workouts: number;
  routines: number;
  customExercises: number;
}

const SET_TAGS: SetTag[] = ['Warm-up', 'Working', 'Drop Set', 'Failure'];
const DAMAGED =
  'This backup is damaged or incomplete. Export a new backup from the device that made it, then try again.';
const NOT_A_BACKUP =
  'This file is not a Forma backup. Choose a backup file made with Export Backup.';

export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function backupFileName(dateIso: string = todayIso()): string {
  return `workout-backup-${dateIso}.json`;
}

function snapshotOf(state: AppState): BackupData {
  return {
    version: STATE_VERSION,
    user: state.user,
    goals: state.goals,
    daily: state.daily,
    workouts: state.workouts,
    plan: state.plan ?? null,
    routines: state.routines,
    schedule: state.schedule,
    customExercises: state.customExercises,
    weightUnit: state.weightUnit,
  };
}

/** All-time working bests per exercise, rebuilt from the saved workouts. */
export function computePersonalRecords(workouts: Workout[]): PersonalRecord[] {
  const names = new Map<string, string>();
  for (const workout of workouts) {
    for (const set of workoutStrengthSets(workout)) {
      const key = set.name.trim().toLowerCase();
      if (key.length > 0 && !names.has(key)) names.set(key, set.name);
    }
  }

  const records: PersonalRecord[] = [];
  for (const name of names.values()) {
    const history = getExerciseHistory(workouts, name);
    if (!history.bestWeightSet && !history.bestVolumeSet) continue;
    records.push({
      exerciseName: name,
      muscleGroup:
        history.bestWeightSet?.muscleGroup ?? history.bestVolumeSet?.muscleGroup ?? 'Chest',
      weight: history.bestWeightSet
        ? { weightKg: history.bestWeightSet.weightKg, reps: history.bestWeightSet.reps }
        : null,
      volume: history.bestVolumeSet
        ? {
            weightKg: history.bestVolumeSet.weightKg,
            reps: history.bestVolumeSet.reps,
            volumeKg: history.bestVolumeSet.weightKg * history.bestVolumeSet.reps,
          }
        : null,
    });
  }
  return records.sort((a, b) => a.exerciseName.localeCompare(b.exerciseName));
}

export function createBackup(state: AppState, now: Date = new Date()): BackupFile {
  const data = snapshotOf(state);
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    app: 'Forma',
    exportedAt: now.toISOString(),
    data,
    personalRecords: computePersonalRecords(data.workouts),
  };
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

/** Starts a browser download for the backup file. Returns false if the browser refuses. */
export function downloadBackup(backup: BackupFile, fileName: string): boolean {
  try {
    const blob = new Blob([serializeBackup(backup)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

/* ---------- Validation ---------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isMuscleGroup(value: unknown): value is MuscleGroup {
  return typeof value === 'string' && (MUSCLE_GROUPS as string[]).includes(value);
}

function isWorkoutType(value: unknown): value is WorkoutType {
  return typeof value === 'string' && (WORKOUT_TYPES as string[]).includes(value);
}

function isSetTag(value: unknown): value is SetTag {
  return typeof value === 'string' && (SET_TAGS as string[]).includes(value);
}

function parseUser(value: unknown): { name: string } | null {
  if (!isRecord(value) || typeof value.name !== 'string') return null;
  return { name: value.name };
}

function parseGoals(value: unknown): Goals | null {
  if (!isRecord(value)) return null;
  const { steps, activeMinutes, workouts, targetWeight } = value;
  if (
    !isFiniteNumber(steps) ||
    !isFiniteNumber(activeMinutes) ||
    !isFiniteNumber(workouts) ||
    !isFiniteNumber(targetWeight) ||
    steps < 0 ||
    activeMinutes < 0 ||
    workouts < 0 ||
    targetWeight < 0
  ) {
    return null;
  }
  return { steps, activeMinutes, workouts, targetWeight };
}

function parseDay(value: unknown): DayMetrics | null {
  if (!isRecord(value) || !isIsoDate(value.date)) return null;
  const num = (raw: unknown) => (isFiniteNumber(raw) && raw >= 0 ? raw : 0);
  const zonesRaw = Array.isArray(value.zones) ? value.zones : [];
  const zones = [0, 1, 2, 3].map((index) => num(zonesRaw[index])) as ZoneMinutes;
  return {
    date: value.date,
    steps: num(value.steps),
    activeMinutes: num(value.activeMinutes),
    calories: num(value.calories),
    distanceKm: num(value.distanceKm),
    restingHr: num(value.restingHr),
    sleepHours: num(value.sleepHours),
    sleepScore: num(value.sleepScore),
    weightKg: num(value.weightKg),
    zones,
  };
}

function parseStrengthExercise(value: unknown): StrengthExercise | null {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.name) ||
    !isMuscleGroup(value.muscleGroup) ||
    !isFiniteNumber(value.weightKg) ||
    value.weightKg < 0 ||
    !isFiniteNumber(value.reps) ||
    value.reps < 0
  ) {
    return null;
  }
  return {
    name: value.name,
    muscleGroup: value.muscleGroup,
    weightKg: value.weightKg,
    reps: value.reps,
  };
}

function parseSetLog(value: unknown): StrengthSetLog | null {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.name) ||
    !isMuscleGroup(value.muscleGroup) ||
    !isFiniteNumber(value.weightKg) ||
    value.weightKg < 0 ||
    !isFiniteNumber(value.reps) ||
    value.reps < 0 ||
    !Number.isInteger(value.reps)
  ) {
    return null;
  }
  if (value.tag !== undefined && !isSetTag(value.tag)) return null;
  return {
    name: value.name,
    muscleGroup: value.muscleGroup,
    weightKg: value.weightKg,
    reps: value.reps,
    ...(value.tag !== undefined ? { tag: value.tag } : {}),
  };
}

function parseWorkout(value: unknown): Workout | null {
  if (!isRecord(value)) return null;
  const {
    id,
    type,
    title,
    date,
    durationMin,
    calories,
    avgHr,
    distanceKm,
    exercises,
    sets,
    notes,
    createdAt,
  } = value;
  if (
    !isNonEmptyString(id) ||
    !isWorkoutType(type) ||
    typeof title !== 'string' ||
    !isIsoDate(date) ||
    !isFiniteNumber(durationMin) ||
    durationMin < 0 ||
    !isFiniteNumber(calories) ||
    calories < 0
  ) {
    return null;
  }
  if (avgHr !== undefined && !isFiniteNumber(avgHr)) return null;
  if (distanceKm !== undefined && !isFiniteNumber(distanceKm)) return null;
  if (notes !== undefined && typeof notes !== 'string') return null;
  if (createdAt !== undefined && typeof createdAt !== 'string') return null;

  let parsedExercises: StrengthExercise[] | undefined;
  if (exercises !== undefined) {
    if (!Array.isArray(exercises)) return null;
    parsedExercises = [];
    for (const item of exercises) {
      const exercise = parseStrengthExercise(item);
      if (!exercise) return null;
      parsedExercises.push(exercise);
    }
  }

  let parsedSets: StrengthSetLog[] | undefined;
  if (sets !== undefined) {
    if (!Array.isArray(sets)) return null;
    parsedSets = [];
    for (const item of sets) {
      const set = parseSetLog(item);
      if (!set) return null;
      parsedSets.push(set);
    }
  }

  return {
    id,
    type,
    title,
    date,
    durationMin,
    calories,
    ...(avgHr !== undefined ? { avgHr } : {}),
    ...(distanceKm !== undefined ? { distanceKm } : {}),
    ...(parsedExercises !== undefined ? { exercises: parsedExercises } : {}),
    ...(parsedSets !== undefined ? { sets: parsedSets } : {}),
    ...(notes !== undefined ? { notes } : {}),
    ...(createdAt !== undefined ? { createdAt } : {}),
  };
}

function parseRoutineExercise(value: unknown): RoutineExercise | null {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) ||
    !isMuscleGroup(value.muscleGroup) ||
    !isFiniteNumber(value.targetSets) ||
    !Number.isInteger(value.targetSets) ||
    value.targetSets < 1 ||
    value.targetSets > 20 ||
    !isFiniteNumber(value.repMin) ||
    !Number.isInteger(value.repMin) ||
    value.repMin < 1 ||
    value.repMin > 100 ||
    !isFiniteNumber(value.repMax) ||
    !Number.isInteger(value.repMax) ||
    value.repMax > 100 ||
    value.repMax < value.repMin ||
    !isFiniteNumber(value.restSec) ||
    !Number.isInteger(value.restSec) ||
    value.restSec < 0 ||
    value.restSec > 3600
  ) {
    return null;
  }
  return {
    id: value.id,
    name: value.name,
    muscleGroup: value.muscleGroup,
    targetSets: value.targetSets,
    repMin: value.repMin,
    repMax: value.repMax,
    restSec: value.restSec,
  };
}

function parseRoutine(value: unknown): Routine | null {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) ||
    !Array.isArray(value.exercises) ||
    typeof value.createdAt !== 'string'
  ) {
    return null;
  }
  if (value.updatedAt !== undefined && typeof value.updatedAt !== 'string') return null;
  const exercises: RoutineExercise[] = [];
  for (const item of value.exercises) {
    const exercise = parseRoutineExercise(item);
    if (!exercise) return null;
    exercises.push(exercise);
  }
  return {
    id: value.id,
    name: value.name,
    exercises,
    createdAt: value.createdAt,
    ...(value.updatedAt !== undefined ? { updatedAt: value.updatedAt } : {}),
  };
}

function parseCustomExercise(value: unknown): CustomExercise | null {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) ||
    !isMuscleGroup(value.muscleGroup)
  ) {
    return null;
  }
  return {
    id: value.id,
    name: value.name,
    muscleGroup: value.muscleGroup,
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : '',
  };
}

function parseSchedule(value: unknown): WeeklySchedule | null {
  if (!isRecord(value)) return null;
  const schedule = createEmptySchedule();
  for (const day of WEEKDAYS) {
    const assigned = value[day.key];
    if (assigned === undefined || assigned === null) continue;
    if (typeof assigned !== 'string') return null;
    schedule[day.key] = assigned.length > 0 ? assigned : null;
  }
  return schedule;
}

/** Returns undefined when the plan exists but is malformed. */
function parsePlan(value: unknown): WorkoutPlan | null | undefined {
  if (value === undefined || value === null) return null;
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    !Array.isArray(value.sessions)
  ) {
    return undefined;
  }
  return {
    ...(value as unknown as WorkoutPlan),
    sourceFileName: typeof value.sourceFileName === 'string' ? value.sourceFileName : '',
    importedAt: typeof value.importedAt === 'string' ? value.importedAt : '',
  };
}

function parseBackupData(
  value: unknown,
): { ok: true; data: BackupData } | { ok: false; error: string } {
  if (!isRecord(value)) return { ok: false, error: DAMAGED };
  if (value.version !== 2 && value.version !== 3 && value.version !== 4) {
    return {
      ok: false,
      error:
        'This backup uses a data version Forma does not support. Update the app, then try again.',
    };
  }

  const user = parseUser(value.user);
  const goals = parseGoals(value.goals);
  if (
    !user ||
    !goals ||
    !Array.isArray(value.daily) ||
    !Array.isArray(value.workouts) ||
    !Array.isArray(value.routines) ||
    !Array.isArray(value.customExercises)
  ) {
    return { ok: false, error: DAMAGED };
  }

  const dailyByDate = new Map<string, DayMetrics>();
  for (const item of value.daily) {
    const day = parseDay(item);
    if (!day) return { ok: false, error: DAMAGED };
    dailyByDate.set(day.date, day);
  }
  const daily = [...dailyByDate.values()].sort((a, b) => a.date.localeCompare(b.date));

  const workouts: Workout[] = [];
  for (const item of value.workouts) {
    const workout = parseWorkout(item);
    if (!workout) return { ok: false, error: DAMAGED };
    workouts.push(workout);
  }

  const routines: Routine[] = [];
  for (const item of value.routines) {
    const routine = parseRoutine(item);
    if (!routine) return { ok: false, error: DAMAGED };
    routines.push(routine);
  }

  const customExercises: CustomExercise[] = [];
  for (const item of value.customExercises) {
    const custom = parseCustomExercise(item);
    if (!custom) return { ok: false, error: DAMAGED };
    customExercises.push(custom);
  }

  const schedule = parseSchedule(value.schedule);
  if (!schedule) return { ok: false, error: DAMAGED };

  if (value.weightUnit !== 'kg' && value.weightUnit !== 'lbs') {
    return { ok: false, error: DAMAGED };
  }
  const weightUnit: WeightUnit = value.weightUnit;

  const plan = parsePlan(value.plan);
  if (plan === undefined) return { ok: false, error: DAMAGED };

  return {
    ok: true,
    data: {
      version: STATE_VERSION,
      user,
      goals,
      daily,
      workouts,
      plan,
      routines,
      schedule,
      customExercises,
      weightUnit,
    },
  };
}

/** Validates a backup file before anything is restored. */
export function parseBackup(text: string, fileName = 'backup.json'): ParseBackupResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return {
      ok: false,
      error: 'This file is not valid JSON. Choose a backup file made with Export Backup.',
    };
  }
  if (!isRecord(raw) || raw.format !== BACKUP_FORMAT) {
    return { ok: false, error: NOT_A_BACKUP };
  }
  if (raw.formatVersion !== BACKUP_FORMAT_VERSION) {
    if (isFiniteNumber(raw.formatVersion) && raw.formatVersion > BACKUP_FORMAT_VERSION) {
      return {
        ok: false,
        error:
          'This backup was made with a newer version of Forma. Update the app, then import it again.',
      };
    }
    return {
      ok: false,
      error: 'This backup uses an unknown format. Export a new backup from Forma, then try again.',
    };
  }

  const parsed = parseBackupData(raw.data);
  if (!parsed.ok) return parsed;

  const exportedAt =
    typeof raw.exportedAt === 'string' && !Number.isNaN(Date.parse(raw.exportedAt))
      ? raw.exportedAt
      : null;
  const personalRecords = computePersonalRecords(parsed.data.workouts);

  return {
    ok: true,
    backup: {
      fileName,
      exportedAt,
      data: parsed.data,
      counts: {
        workouts: parsed.data.workouts.length,
        routines: parsed.data.routines.length,
        customExercises: parsed.data.customExercises.length,
        personalRecords: personalRecords.length,
      },
    },
  };
}

/* ---------- Restore ---------- */

/**
 * Adds backup items that are not on this device yet. Current items win on an
 * id clash, current settings stay, and an in-progress session is untouched.
 */
export function mergeBackup(
  current: AppState,
  backup: BackupData,
  today: string,
): { state: AppState; added: MergeCounts } {
  const workoutIds = new Set(current.workouts.map((workout) => workout.id));
  const addedWorkouts = backup.workouts.filter((workout) => !workoutIds.has(workout.id));

  const routineIds = new Set(current.routines.map((routine) => routine.id));
  const addedRoutines = backup.routines.filter((routine) => !routineIds.has(routine.id));
  for (const routine of addedRoutines) routineIds.add(routine.id);

  const schedule: WeeklySchedule = { ...current.schedule };
  for (const day of WEEKDAYS) {
    const incoming = backup.schedule[day.key];
    if (!schedule[day.key] && incoming && routineIds.has(incoming)) {
      schedule[day.key] = incoming;
    }
  }

  const customIds = new Set(current.customExercises.map((exercise) => exercise.id));
  const addedCustom = backup.customExercises.filter((exercise) => !customIds.has(exercise.id));

  const daysByDate = new Map(current.daily.map((day) => [day.date, day]));
  for (const day of backup.daily) {
    if (!daysByDate.has(day.date)) daysByDate.set(day.date, day);
  }
  const daily = ensureDay(
    [...daysByDate.values()].sort((a, b) => a.date.localeCompare(b.date)),
    today,
  );

  return {
    state: {
      ...current,
      version: STATE_VERSION,
      workouts: [...current.workouts, ...addedWorkouts],
      routines: [...current.routines, ...addedRoutines],
      schedule,
      customExercises: [...current.customExercises, ...addedCustom],
      daily,
      plan: current.plan ?? backup.plan ?? null,
    },
    added: {
      workouts: addedWorkouts.length,
      routines: addedRoutines.length,
      customExercises: addedCustom.length,
    },
  };
}

/** Replaces everything on this device with the backup. In-progress work is cleared. */
export function restoreBackup(backup: BackupData, today: string): AppState {
  const base = createEmptyState(today);
  const routineIds = new Set(backup.routines.map((routine) => routine.id));
  const schedule = createEmptySchedule();
  for (const day of WEEKDAYS) {
    const assigned = backup.schedule[day.key];
    if (assigned && routineIds.has(assigned)) schedule[day.key] = assigned;
  }

  return {
    ...base,
    version: STATE_VERSION,
    user: backup.user,
    goals: backup.goals,
    daily: ensureDay(backup.daily, today),
    workouts: backup.workouts,
    plan: backup.plan ?? null,
    routines: backup.routines,
    schedule,
    customExercises: backup.customExercises,
    activeSession: null,
    weightUnit: backup.weightUnit,
  };
}

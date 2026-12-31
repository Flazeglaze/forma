import type {
  ActiveSession,
  AppState,
  CustomExercise,
  DayMetrics,
  Goals,
  Routine,
  WeeklySchedule,
} from './types';
import { todayIso } from './lib/date';
import { createEmptySchedule, normalizeSchedule } from './lib/training';

/** Single versioned key that holds workouts, routines, library entries and settings. */
export const STORAGE_KEY = 'forma-fitness-state-v1';
export const STATE_VERSION = 4;
/** Copy of an unreadable stored value, kept before the next save replaces it. */
export const RECOVERY_KEY = `${STORAGE_KEY}.unreadable`;

export type SaveStatus = 'saved' | 'full' | 'unavailable';

export interface LoadedState {
  state: AppState | null;
  problem: SaveStatus | 'corrupt' | null;
}

export interface SaveOutcome {
  ok: boolean;
  problem: SaveStatus | null;
}

export const DEFAULT_GOALS: Goals = {
  steps: 10000,
  activeMinutes: 150,
  workouts: 3,
  targetWeight: 70,
};

export function createBlankDay(date: string): DayMetrics {
  return {
    date,
    steps: 0,
    activeMinutes: 0,
    calories: 0,
    distanceKm: 0,
    restingHr: 0,
    sleepHours: 0,
    sleepScore: 0,
    weightKg: 0,
    zones: [0, 0, 0, 0],
  };
}

export function ensureDay(daily: DayMetrics[], date: string): DayMetrics[] {
  if (daily.some((day) => day.date === date)) return daily;
  return [...daily, createBlankDay(date)].sort((a, b) => a.date.localeCompare(b.date));
}

export function createEmptyState(today: string = todayIso()): AppState {
  return {
    version: STATE_VERSION,
    user: { name: '' },
    goals: { ...DEFAULT_GOALS },
    daily: [createBlankDay(today)],
    workouts: [],
    plan: null,
    routines: [],
    schedule: createEmptySchedule(),
    customExercises: [],
    activeSession: null,
    weightUnit: 'kg',
  };
}

function isRoutine(value: unknown): value is Routine {
  if (!value || typeof value !== 'object') return false;
  const routine = value as Partial<Routine>;
  return (
    typeof routine.id === 'string' &&
    typeof routine.name === 'string' &&
    Array.isArray(routine.exercises)
  );
}

function isCustomExercise(value: unknown): value is CustomExercise {
  if (!value || typeof value !== 'object') return false;
  const exercise = value as Partial<CustomExercise>;
  return (
    typeof exercise.id === 'string' &&
    typeof exercise.name === 'string' &&
    typeof exercise.muscleGroup === 'string'
  );
}

function isActiveSession(value: unknown): value is ActiveSession {
  if (!value || typeof value !== 'object') return false;
  const session = value as Partial<ActiveSession>;
  return (
    typeof session.id === 'string' &&
    typeof session.title === 'string' &&
    typeof session.date === 'string' &&
    typeof session.startedAt === 'string' &&
    Array.isArray(session.exercises)
  );
}

/**
 * Accepts state from v2 (light dashboard), v3 (routines) and v4 (set tags and
 * weight unit) and upgrades it in place. Existing workouts, daily metrics,
 * goals and imported plans are carried over untouched. Version 1 was sample
 * data and stays ignored.
 */
export function normalizeState(parsed: unknown): AppState | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const source = parsed as Partial<AppState>;
  const supportedVersion =
    source.version === 2 || source.version === 3 || source.version === 4;
  if (
    !supportedVersion ||
    !source.goals ||
    !Array.isArray(source.daily) ||
    !Array.isArray(source.workouts) ||
    source.daily.length === 0
  ) {
    return null;
  }

  const schedule: WeeklySchedule = normalizeSchedule(source.schedule);

  return {
    version: STATE_VERSION,
    user:
      source.user && typeof source.user.name === 'string' ? source.user : { name: '' },
    goals: source.goals,
    daily: source.daily,
    workouts: source.workouts,
    plan: source.plan ?? null,
    routines: Array.isArray(source.routines)
      ? source.routines.filter(isRoutine)
      : [],
    schedule,
    customExercises: Array.isArray(source.customExercises)
      ? source.customExercises.filter(isCustomExercise)
      : [],
    activeSession: isActiveSession(source.activeSession) ? source.activeSession : null,
    weightUnit: source.weightUnit === 'lbs' ? 'lbs' : 'kg',
  };
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    // Browsers that block storage throw when the localStorage getter is read.
    return null;
  }
}

function classifyStorageError(error: unknown): SaveStatus {
  if (error instanceof DOMException) {
    if (
      error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      error.code === 22 ||
      error.code === 1014
    ) {
      return 'full';
    }
  }
  return 'unavailable';
}

/** Reads the single stored state and reports why it could not be read, if so. */
export function loadStoredState(): LoadedState {
  const storage = getStorage();
  if (!storage) return { state: null, problem: 'unavailable' };

  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch (error) {
    return { state: null, problem: classifyStorageError(error) };
  }

  if (!raw) return { state: null, problem: null };

  try {
    const state = normalizeState(JSON.parse(raw));
    if (state) return { state, problem: null };
  } catch {
    // Fall through: the stored text is not readable JSON.
  }

  // Keep the unreadable text under a recovery key before the next save replaces it.
  try {
    if (!storage.getItem(RECOVERY_KEY)) storage.setItem(RECOVERY_KEY, raw);
  } catch {
    // The recovery copy is best-effort only.
  }
  return { state: null, problem: 'corrupt' };
}

/** Writes the whole state under the single key and reports storage failures. */
export function saveState(state: AppState): SaveOutcome {
  const storage = getStorage();
  if (!storage) return { ok: false, problem: 'unavailable' };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true, problem: null };
  } catch (error) {
    return { ok: false, problem: classifyStorageError(error) };
  }
}

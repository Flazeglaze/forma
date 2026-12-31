export type WorkoutType =
  | 'Strength'
  | 'Run'
  | 'Cycle'
  | 'Swim'
  | 'HIIT'
  | 'Walk'
  | 'Mobility';

export type MuscleGroup = 'Chest' | 'Back' | 'Legs' | 'Shoulders' | 'Arms' | 'Core';

export type WeightUnit = 'kg' | 'lbs';

export type SetTag = 'Warm-up' | 'Working' | 'Drop Set' | 'Failure';

export type ZoneMinutes = [number, number, number, number];

export interface StrengthExercise {
  name: string;
  muscleGroup: MuscleGroup;
  weightKg: number;
  reps: number;
}

export interface StrengthSetLog {
  name: string;
  muscleGroup: MuscleGroup;
  weightKg: number;
  reps: number;
  /** Added in state v4. Older logs have no tag and count as Working. */
  tag?: SetTag;
}

export interface Workout {
  id: string;
  type: WorkoutType;
  title: string;
  date: string;
  durationMin: number;
  calories: number;
  avgHr?: number;
  distanceKm?: number;
  exercises?: StrengthExercise[];
  /** Full set-by-set strength log, added in state v3. Older workouts only have exercises. */
  sets?: StrengthSetLog[];
  notes?: string;
  createdAt?: string;
}

export interface DayMetrics {
  date: string;
  steps: number;
  activeMinutes: number;
  calories: number;
  distanceKm: number;
  restingHr: number;
  sleepHours: number;
  sleepScore: number;
  weightKg: number;
  zones: ZoneMinutes;
}

export interface Goals {
  steps: number;
  activeMinutes: number;
  workouts: number;
  targetWeight: number;
}

export interface PlanExercise {
  id: string;
  name: string;
  sets: number | null;
  reps: string | null;
  load?: string;
  weightKg?: number;
  note?: string;
  raw: string;
  catalogName?: string;
}

export interface PlanSession {
  id: string;
  dayLabel: string;
  title: string;
  type: WorkoutType;
  exercises: PlanExercise[];
  notes: string[];
  isRest?: boolean;
}

export interface WorkoutPlan {
  id: string;
  name: string;
  sourceFileName: string;
  importedAt: string;
  pageCount?: number;
  sessions: PlanSession[];
}

export interface WorkoutPresetExercise {
  name: string;
  weightKg?: number;
  reps?: number;
}

export interface WorkoutPreset {
  type: WorkoutType;
  title: string;
  notes?: string;
  exercises?: WorkoutPresetExercise[];
}

/* ---------- Planner, routines and active session ---------- */

export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type WeeklySchedule = Record<WeekdayKey, string | null>;

export interface RoutineExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  targetSets: number;
  repMin: number;
  repMax: number;
  restSec: number;
}

export interface Routine {
  id: string;
  name: string;
  exercises: RoutineExercise[];
  createdAt: string;
  updatedAt?: string;
}

export interface CustomExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  createdAt: string;
}

export interface SessionSet {
  id: string;
  weightKg: number | null;
  reps: number | null;
  done: boolean;
  /** Added in state v4. Missing tags count as Working. */
  tag?: SetTag;
}

export interface SessionExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  targetSets: number;
  repMin: number;
  repMax: number;
  restSec: number;
  sets: SessionSet[];
}

export interface ActiveSession {
  id: string;
  routineId: string | null;
  title: string;
  date: string;
  startedAt: string;
  exercises: SessionExercise[];
}

export interface AppState {
  version: number;
  user: { name: string };
  goals: Goals;
  daily: DayMetrics[];
  workouts: Workout[];
  plan?: WorkoutPlan | null;
  routines: Routine[];
  schedule: WeeklySchedule;
  customExercises: CustomExercise[];
  activeSession: ActiveSession | null;
  /** Display and entry unit for weights and volume. Stored values stay in kg. */
  weightUnit: WeightUnit;
}

export interface WorkoutSummaryPr {
  exerciseName: string;
  muscleGroup: MuscleGroup;
  weightPr: { weightKg: number; reps: number } | null;
  volumePr: { weightKg: number; reps: number; volumeKg: number } | null;
}

export interface WorkoutSummary {
  title: string;
  date: string;
  durationMin: number;
  setsCount: number;
  volumeKg: number;
  prs: WorkoutSummaryPr[];
}

export type TabId = 'dashboard' | 'log' | 'planner';

/** Legacy view ids kept so older dashboard modules still typecheck. */
export type ViewId = 'overview' | 'activity' | 'workouts' | 'records' | 'progress';

export type WorkoutFilter = 'All' | 'Strength' | 'Cardio' | 'Mobility';

export interface ToastMessage {
  id: number;
  title: string;
  detail?: string;
}

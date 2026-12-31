import { EXERCISES, MUSCLE_GROUPS } from '../catalog';
import type {
  DayMetrics,
  MuscleGroup,
  StrengthExercise,
  Workout,
  ZoneMinutes,
} from '../types';
import { addDays, mondayOf } from './date';

export const CALORIE_GOAL = 600;
export const WEEK_DISTANCE_GOAL = 25;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, step = 1): number {
  return Math.round(value / step) * step;
}

export function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

export interface DayTotals {
  steps: number;
  activeMinutes: number;
  calories: number;
  distanceKm: number;
  zones: ZoneMinutes;
}

export function sumDays(days: DayMetrics[]): DayTotals {
  return days.reduce<DayTotals>(
    (totals, day) => ({
      steps: totals.steps + day.steps,
      activeMinutes: totals.activeMinutes + day.activeMinutes,
      calories: totals.calories + day.calories,
      distanceKm: totals.distanceKm + day.distanceKm,
      zones: [
        totals.zones[0] + day.zones[0],
        totals.zones[1] + day.zones[1],
        totals.zones[2] + day.zones[2],
        totals.zones[3] + day.zones[3],
      ],
    }),
    { steps: 0, activeMinutes: 0, calories: 0, distanceKm: 0, zones: [0, 0, 0, 0] },
  );
}

export function getWeekDays(daily: DayMetrics[], today: string): DayMetrics[] {
  const start = mondayOf(today);
  return daily.filter((day) => day.date >= start && day.date <= today);
}

export function getWindowDays(daily: DayMetrics[], endIso: string, length: number): DayMetrics[] {
  const startExclusive = addDays(endIso, -length);
  return daily.filter((day) => day.date > startExclusive && day.date <= endIso);
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

export function calculateE1rm(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  return weightKg * (1 + reps / 30);
}

export function workoutZoneMinutes(workout: Workout): ZoneMinutes {
  const duration = workout.durationMin;
  const hr = workout.avgHr ?? 0;

  if (workout.type === 'Mobility' || workout.type === 'Walk') {
    return [duration, 0, 0, 0];
  }

  if (workout.type === 'Strength') {
    const moderate = Math.round(duration * 0.55);
    return [moderate, duration - moderate, 0, 0];
  }

  if (workout.type === 'HIIT') {
    if (hr >= 160) return [0, 0, 0, duration];
    if (hr >= 145) return [0, 0, duration, 0];
    return [0, duration, 0, 0];
  }

  if (hr >= 165) return [0, 0, 0, duration];
  if (hr >= 145) return [0, 0, duration, 0];
  if (hr >= 125) return [0, duration, 0, 0];
  return [duration, 0, 0, 0];
}

/**
 * Adds a workout to a day of activity totals. Use direction = -1 to undo it.
 */
export function applyWorkoutToDaily(
  day: DayMetrics,
  workout: Workout,
  direction: 1 | -1 = 1,
): DayMetrics {
  const distance = workout.distanceKm ?? 0;
  const stepFactor = workout.type === 'Run' ? 1250 : workout.type === 'Walk' ? 1300 : 0;
  const addedSteps = Math.round(distance * stepFactor);
  const zoneMinutes = workoutZoneMinutes(workout);

  return {
    ...day,
    steps: Math.max(0, day.steps + direction * addedSteps),
    activeMinutes: Math.max(0, day.activeMinutes + direction * workout.durationMin),
    calories: Math.max(0, day.calories + direction * workout.calories),
    distanceKm: Math.max(0, roundTo(day.distanceKm + direction * distance, 0.01)),
    zones: day.zones.map((minutes, index) =>
      Math.max(0, minutes + direction * zoneMinutes[index]),
    ) as ZoneMinutes,
  };
}

export function sortWorkouts(workouts: Workout[]): Workout[] {
  return [...workouts].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
  });
}

export function countWorkoutsInRange(workouts: Workout[], start: string, end: string): number {
  return workouts.filter((workout) => workout.date >= start && workout.date <= end).length;
}

export function workoutDatesInRange(
  workouts: Workout[],
  start: string,
  end: string,
): Set<string> {
  return new Set(
    workouts
      .filter((workout) => workout.date >= start && workout.date <= end)
      .map((workout) => workout.date),
  );
}

function bestE1rmByExercise(workouts: Workout[]): Map<string, number> {
  const bests = new Map<string, number>();
  for (const workout of workouts) {
    for (const exercise of workout.exercises ?? []) {
      const e1rm = calculateE1rm(exercise.weightKg, exercise.reps);
      if (e1rm > (bests.get(exercise.name) ?? 0)) {
        bests.set(exercise.name, e1rm);
      }
    }
  }
  return bests;
}

export function getNewPrNames(existing: Workout[], candidate: Workout): string[] {
  const bests = bestE1rmByExercise(existing);
  const names: string[] = [];
  const seen = new Set<string>();

  for (const exercise of candidate.exercises ?? []) {
    const e1rm = calculateE1rm(exercise.weightKg, exercise.reps);
    if (
      e1rm > (bests.get(exercise.name) ?? 0) + 0.001 &&
      !seen.has(exercise.name)
    ) {
      names.push(exercise.name);
      seen.add(exercise.name);
    }
  }

  return names;
}

export interface PrHistoryPoint {
  date: string;
  e1rm: number;
  weightKg: number;
  reps: number;
}

export interface PersonalRecord {
  name: string;
  muscleGroup: MuscleGroup;
  weightKg: number;
  reps: number;
  e1rm: number;
  date: string;
  gain: number;
  history: PrHistoryPoint[];
}

export function getStrengthRecords(workouts: Workout[]): PersonalRecord[] {
  const byExercise = new Map<string, Map<string, PrHistoryPoint>>();
  const ascending = [...workouts].sort((a, b) => a.date.localeCompare(b.date));

  for (const workout of ascending) {
    for (const exercise of workout.exercises ?? []) {
      const e1rm = calculateE1rm(exercise.weightKg, exercise.reps);
      if (e1rm <= 0) continue;
      const byDate = byExercise.get(exercise.name) ?? new Map<string, PrHistoryPoint>();
      const previous = byDate.get(workout.date);
      if (!previous || e1rm > previous.e1rm) {
        byDate.set(workout.date, {
          date: workout.date,
          e1rm,
          weightKg: exercise.weightKg,
          reps: exercise.reps,
        });
      }
      byExercise.set(exercise.name, byDate);
    }
  }

  const records: PersonalRecord[] = [];
  for (const definition of EXERCISES) {
    const byDate = byExercise.get(definition.name);
    if (!byDate || byDate.size === 0) continue;

    const history = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
    let best = history[0];
    for (const point of history) {
      if (point.e1rm > best.e1rm) best = point;
    }

    records.push({
      name: definition.name,
      muscleGroup: definition.muscleGroup,
      weightKg: best.weightKg,
      reps: best.reps,
      e1rm: best.e1rm,
      date: best.date,
      gain: best.e1rm - history[0].e1rm,
      history,
    });
  }

  return records;
}

export function getVolumeByMuscle(
  workouts: Workout[],
  fromIso: string,
  toIso: string,
): { group: MuscleGroup; volumeKg: number }[] {
  const totals = new Map<MuscleGroup, number>(MUSCLE_GROUPS.map((group) => [group, 0]));

  for (const workout of workouts) {
    if (workout.date < fromIso || workout.date > toIso) continue;
    for (const exercise of workout.exercises ?? []) {
      const volume = exercise.weightKg * exercise.reps;
      totals.set(exercise.muscleGroup, (totals.get(exercise.muscleGroup) ?? 0) + volume);
    }
  }

  return MUSCLE_GROUPS.map((group) => ({
    group,
    volumeKg: Math.round(totals.get(group) ?? 0),
  }));
}

export function strengthSummary(exercises: StrengthExercise[] | undefined): string {
  if (!exercises || exercises.length === 0) return 'Strength session';
  if (exercises.length === 1) {
    const [exercise] = exercises;
    return `${exercise.name} ${exercise.weightKg} kg × ${exercise.reps}`;
  }
  return `${exercises.length} exercises`;
}

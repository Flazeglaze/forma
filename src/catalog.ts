import type { MuscleGroup, WorkoutType } from './types';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
];

export const EXERCISES: { name: string; muscleGroup: MuscleGroup }[] = [
  // Chest
  { name: 'Bench press', muscleGroup: 'Chest' },
  { name: 'Incline dumbbell press', muscleGroup: 'Chest' },
  { name: 'Dumbbell fly', muscleGroup: 'Chest' },
  { name: 'Cable crossover', muscleGroup: 'Chest' },
  { name: 'Push-up', muscleGroup: 'Chest' },
  { name: 'Decline bench press', muscleGroup: 'Chest' },
  // Back
  { name: 'Deadlift', muscleGroup: 'Back' },
  { name: 'Barbell row', muscleGroup: 'Back' },
  { name: 'Pull-up', muscleGroup: 'Back' },
  { name: 'Lat pulldown', muscleGroup: 'Back' },
  { name: 'Seated cable row', muscleGroup: 'Back' },
  { name: 'Single-arm dumbbell row', muscleGroup: 'Back' },
  // Legs
  { name: 'Back squat', muscleGroup: 'Legs' },
  { name: 'Romanian deadlift', muscleGroup: 'Legs' },
  { name: 'Leg press', muscleGroup: 'Legs' },
  { name: 'Bulgarian split squat', muscleGroup: 'Legs' },
  { name: 'Walking lunge', muscleGroup: 'Legs' },
  { name: 'Leg curl', muscleGroup: 'Legs' },
  { name: 'Standing calf raise', muscleGroup: 'Legs' },
  // Shoulders
  { name: 'Overhead press', muscleGroup: 'Shoulders' },
  { name: 'Lateral raise', muscleGroup: 'Shoulders' },
  { name: 'Front raise', muscleGroup: 'Shoulders' },
  { name: 'Arnold press', muscleGroup: 'Shoulders' },
  { name: 'Rear delt fly', muscleGroup: 'Shoulders' },
  { name: 'Face pull', muscleGroup: 'Shoulders' },
  // Arms
  { name: 'Dumbbell curl', muscleGroup: 'Arms' },
  { name: 'Tricep pushdown', muscleGroup: 'Arms' },
  { name: 'Hammer curl', muscleGroup: 'Arms' },
  { name: 'Skull crusher', muscleGroup: 'Arms' },
  { name: 'Preacher curl', muscleGroup: 'Arms' },
  { name: 'Overhead tricep extension', muscleGroup: 'Arms' },
  // Core
  { name: 'Cable crunch', muscleGroup: 'Core' },
  { name: 'Plank', muscleGroup: 'Core' },
  { name: 'Hanging leg raise', muscleGroup: 'Core' },
  { name: 'Russian twist', muscleGroup: 'Core' },
  { name: 'Ab wheel rollout', muscleGroup: 'Core' },
  { name: 'Dead bug', muscleGroup: 'Core' },
];

export const WORKOUT_TYPES: WorkoutType[] = [
  'Strength',
  'Run',
  'Cycle',
  'Swim',
  'HIIT',
  'Walk',
  'Mobility',
];

export const DISTANCE_TYPES: WorkoutType[] = ['Run', 'Cycle', 'Swim', 'Walk'];

export const DEFAULT_TITLES: Record<WorkoutType, string> = {
  Strength: 'Strength session',
  Run: 'Morning run',
  Cycle: 'Weekend ride',
  Swim: 'Pool session',
  HIIT: 'Interval session',
  Walk: 'Recovery walk',
  Mobility: 'Mobility reset',
};

export function workoutCategory(type: WorkoutType): Exclude<WorkoutFilterCategory, 'All'> {
  if (type === 'Strength') return 'Strength';
  if (type === 'Mobility') return 'Mobility';
  return 'Cardio';
}

type WorkoutFilterCategory = 'All' | 'Strength' | 'Cardio' | 'Mobility';

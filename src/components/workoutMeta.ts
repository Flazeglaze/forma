import {
  Bike,
  Dumbbell,
  Flame,
  Footprints,
  PersonStanding,
  Waves,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import type { WorkoutType } from '../types';

export interface WorkoutTypeMeta {
  icon: LucideIcon;
  color: string;
  tint: string;
}

export const WORKOUT_META: Record<WorkoutType, WorkoutTypeMeta> = {
  Strength: { icon: Dumbbell, color: '#3454e8', tint: '#e8edff' },
  Run: { icon: Footprints, color: '#d9552f', tint: '#ffede6' },
  Cycle: { icon: Bike, color: '#0e8777', tint: '#dff3ee' },
  Swim: { icon: Waves, color: '#187ca8', tint: '#e1f2fa' },
  HIIT: { icon: Flame, color: '#b7376f', tint: '#fbe5f0' },
  Walk: { icon: PersonStanding, color: '#687a24', tint: '#f0f4da' },
  Mobility: { icon: Wind, color: '#7650c8', tint: '#efe8fb' },
};

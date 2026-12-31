import type { WeightUnit } from '../types';

export const KG_PER_LB = 0.45359237;

export const WEIGHT_KG_STEP = 0.5;
export const WEIGHT_LBS_STEP = 2.5;
export const WEIGHT_KG_MAX = 300;
export const WEIGHT_LBS_MAX = 660;

export const REPS_MIN = 1;
export const REPS_MAX = 100;

export function weightStep(unit: WeightUnit): number {
  return unit === 'kg' ? WEIGHT_KG_STEP : WEIGHT_LBS_STEP;
}

export function weightMax(unit: WeightUnit): number {
  return unit === 'kg' ? WEIGHT_KG_MAX : WEIGHT_LBS_MAX;
}

export function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/** Stored kilograms to the nearest grid value in the display unit (0.5 kg or 2.5 lbs). */
export function kgToDisplayWeight(kg: number, unit: WeightUnit): number {
  const raw = unit === 'kg' ? kg : kg / KG_PER_LB;
  return roundToStep(raw, weightStep(unit));
}

/** Grid value from the wheel back to canonical kilograms. */
export function displayWeightToKg(value: number, unit: WeightUnit): number {
  const kg = unit === 'kg' ? value : value * KG_PER_LB;
  return Math.round(kg * 1000) / 1000;
}

export function clampDisplayWeight(value: number, unit: WeightUnit): number {
  const max = weightMax(unit);
  return Math.min(max, Math.max(0, roundToStep(value, weightStep(unit))));
}

export function convertVolumeKg(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kg / KG_PER_LB;
}

/** 60 → "60", 62.5 → "62.5", 132.5 → "132.5". */
export function formatWeightNumber(displayValue: number): string {
  return String(Math.round(displayValue * 10) / 10);
}

/** 62.5 kg → "62.5 kg" or "137.5 lbs" on the display grid. */
export function formatWeight(kg: number, unit: WeightUnit): string {
  return `${formatWeightNumber(kgToDisplayWeight(kg, unit))} ${unit}`;
}

/** 62.5 kg × 8 → "62.5 kg × 8" or "137.5 lbs × 8". */
export function formatWeightPair(weightKg: number, reps: number, unit: WeightUnit): string {
  return `${formatWeight(weightKg, unit)} × ${reps}`;
}

const KG_VALUES: number[] = Array.from(
  { length: Math.round(WEIGHT_KG_MAX / WEIGHT_KG_STEP) + 1 },
  (_, index) => index * WEIGHT_KG_STEP,
);
const LBS_VALUES: number[] = Array.from(
  { length: Math.round(WEIGHT_LBS_MAX / WEIGHT_LBS_STEP) + 1 },
  (_, index) => index * WEIGHT_LBS_STEP,
);

const KG_LABELS = KG_VALUES.map((value) => `${formatWeightNumber(value)} kg`);
const LBS_LABELS = LBS_VALUES.map((value) => `${formatWeightNumber(value)} lbs`);

export function weightValues(unit: WeightUnit): number[] {
  return unit === 'kg' ? KG_VALUES : LBS_VALUES;
}

export function weightLabels(unit: WeightUnit): string[] {
  return unit === 'kg' ? KG_LABELS : LBS_LABELS;
}

export function weightGridIndex(displayValue: number, unit: WeightUnit): number {
  const values = weightValues(unit);
  const index = Math.round(displayValue / weightStep(unit));
  return Math.min(values.length - 1, Math.max(0, index));
}

export function weightFromGridIndex(index: number, unit: WeightUnit): number {
  const values = weightValues(unit);
  const safe = Math.min(values.length - 1, Math.max(0, index));
  return values[safe];
}

export const REP_VALUES: number[] = Array.from(
  { length: REPS_MAX - REPS_MIN + 1 },
  (_, index) => REPS_MIN + index,
);
export const REP_LABELS: string[] = REP_VALUES.map(String);

export function clampReps(value: number): number {
  return Math.min(REPS_MAX, Math.max(REPS_MIN, Math.round(value)));
}

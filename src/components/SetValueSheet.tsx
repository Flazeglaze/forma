import { useState } from 'react';
import type { WeightUnit } from '../types';
import {
  REP_VALUES,
  REP_LABELS,
  REPS_MIN,
  displayWeightToKg,
  kgToDisplayWeight,
  weightFromGridIndex,
  weightGridIndex,
  weightLabels,
  weightStep,
} from '../lib/units';
import { Sheet } from './Sheet';
import { WheelPicker } from './WheelPicker';

interface SetValueSheetProps {
  field: 'weight' | 'reps';
  exerciseName: string;
  setNumber: number;
  unit: WeightUnit;
  /** Starting value: a grid weight in `unit` for weight, a rep count for reps. */
  initialValue: number;
  onUnitChange: (unit: WeightUnit) => void;
  onClose: () => void;
  onClear: () => void;
  onConfirm: (value: number) => void;
}

/** Frosted bottom sheet with a drum-roller wheel for one set's weight or reps. */
export function SetValueSheet({
  field,
  exerciseName,
  setNumber,
  unit,
  initialValue,
  onUnitChange,
  onClose,
  onClear,
  onConfirm,
}: SetValueSheetProps) {
  const [draft, setDraft] = useState(initialValue);
  const isWeight = field === 'weight';

  function switchUnit(nextUnit: WeightUnit) {
    if (!isWeight || nextUnit === unit) return;
    setDraft(kgToDisplayWeight(displayWeightToKg(draft, unit), nextUnit));
    onUnitChange(nextUnit);
  }

  return (
    <Sheet
      open
      title={isWeight ? 'Weight' : 'Reps'}
      subtitle={`Set ${setNumber} · ${exerciseName}`}
      onClose={onClose}
      panelClassName="is-compact"
      footer={
        <>
          <button type="button" className="text-btn sheet-clear-btn" onClick={onClear}>
            Clear
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onConfirm(draft)}>
            Done
          </button>
        </>
      }
    >
      <div className="wheel-sheet">
        {isWeight && (
          <div className="unit-toggle-row">
            <div className="segmented" role="group" aria-label="Weight unit">
              <button
                type="button"
                className={unit === 'kg' ? 'is-active' : ''}
                aria-pressed={unit === 'kg'}
                onClick={() => switchUnit('kg')}
              >
                kg
              </button>
              <button
                type="button"
                className={unit === 'lbs' ? 'is-active' : ''}
                aria-pressed={unit === 'lbs'}
                onClick={() => switchUnit('lbs')}
              >
                lbs
              </button>
            </div>
            <span className="unit-hint">
              Step {weightStep(unit)} {unit}
            </span>
          </div>
        )}

        {isWeight ? (
          <WheelPicker
            key={unit}
            options={weightLabels(unit)}
            value={weightGridIndex(draft, unit)}
            onChange={(index) => setDraft(weightFromGridIndex(index, unit))}
            ariaLabel={`Weight in ${unit === 'kg' ? 'kilograms' : 'pounds'}`}
          />
        ) : (
          <WheelPicker
            options={REP_LABELS}
            value={Math.max(0, Math.min(REP_VALUES.length - 1, draft - REPS_MIN))}
            onChange={(index) => setDraft(REP_VALUES[index])}
            ariaLabel="Repetitions"
          />
        )}

        <p className="wheel-hint">
          {isWeight ? 'Flick or scroll to set the weight.' : 'Flick or scroll to set the reps.'}
        </p>
      </div>
    </Sheet>
  );
}

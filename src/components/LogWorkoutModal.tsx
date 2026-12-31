import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import {
  DEFAULT_TITLES,
  DISTANCE_TYPES,
  EXERCISES,
  WORKOUT_TYPES,
} from '../catalog';
import type { StrengthExercise, Workout, WorkoutPreset, WorkoutType } from '../types';
import { formatPace } from '../lib/date';
import { Modal } from './Modal';
import { WORKOUT_META } from './workoutMeta';

interface LogWorkoutModalProps {
  open: boolean;
  today: string;
  minDate: string;
  preset?: WorkoutPreset | null;
  onClose: () => void;
  onSave: (workout: Workout) => void;
}

interface ExerciseDraft {
  key: string;
  name: string;
  weightKg: string;
  reps: string;
}

type FormErrors = Record<string, string>;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="form-error" role="alert">
      {message}
    </p>
  );
}

export function LogWorkoutModal({
  open,
  today,
  minDate,
  preset = null,
  onClose,
  onSave,
}: LogWorkoutModalProps) {
  const [type, setType] = useState<WorkoutType>('Strength');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [duration, setDuration] = useState('');
  const [calories, setCalories] = useState('');
  const [avgHr, setAvgHr] = useState('');
  const [distance, setDistance] = useState('');
  const [notes, setNotes] = useState('');
  const [exercises, setExercises] = useState<ExerciseDraft[]>([
    { key: 'exercise-0', name: 'Bench press', weightKg: '', reps: '' },
  ]);
  const [errors, setErrors] = useState<FormErrors>({});
  const nextKey = useRef(1);

  useEffect(() => {
    if (!open) return;
    const nextType = preset?.type ?? 'Strength';
    const presetRows = nextType === 'Strength' ? (preset?.exercises ?? []).slice(0, 6) : [];

    setType(nextType);
    setTitle(preset?.title ?? '');
    setDate(today);
    setDuration('');
    setCalories('');
    setAvgHr('');
    setDistance('');
    setNotes(preset?.notes ?? '');
    if (presetRows.length > 0) {
      setExercises(
        presetRows.map((exercise, index) => ({
          key: `exercise-${index}`,
          name: exercise.name,
          weightKg: exercise.weightKg !== undefined ? String(exercise.weightKg) : '',
          reps: exercise.reps !== undefined ? String(exercise.reps) : '',
        })),
      );
      nextKey.current = presetRows.length;
    } else {
      setExercises([{ key: 'exercise-0', name: 'Bench press', weightKg: '', reps: '' }]);
      nextKey.current = 1;
    }
    setErrors({});
  }, [open, preset, today]);

  const hasDistance = DISTANCE_TYPES.includes(type);
  const isStrength = type === 'Strength';

  const durationNumber = Number(duration);
  const distanceNumber = Number(distance);
  let distanceHelper = '';
  if (hasDistance && durationNumber > 0 && distanceNumber > 0) {
    if (type === 'Cycle') {
      distanceHelper = `Average speed ${(distanceNumber / (durationNumber / 60)).toFixed(1)} km/h`;
    } else if (type === 'Swim') {
      distanceHelper = `Pace ${formatPace(durationNumber / (distanceNumber * 10))} per 100 m`;
    } else {
      distanceHelper = `Pace ${formatPace(durationNumber / distanceNumber)} /km`;
    }
  }

  function updateExercise(key: string, field: 'name' | 'weightKg' | 'reps', value: string) {
    setExercises((rows) =>
      rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
    if (errors.exercises) setErrors((current) => ({ ...current, exercises: '' }));
  }

  function addExercise() {
    if (exercises.length >= 6) return;
    const used = new Set(exercises.map((row) => row.name));
    const nextName = EXERCISES.find((exercise) => !used.has(exercise.name))?.name ?? 'Bench press';
    const key = `exercise-${nextKey.current}`;
    nextKey.current += 1;
    setExercises((rows) => [...rows, { key, name: nextName, weightKg: '', reps: '' }]);
  }

  function removeExercise(key: string) {
    setExercises((rows) => (rows.length > 1 ? rows.filter((row) => row.key !== key) : rows));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    if (!date) {
      nextErrors.date = 'Choose a date.';
    } else if (date < minDate || date > today) {
      nextErrors.date = 'Choose a date from the last 12 months, up to today.';
    }

    const durationNumber = Number(duration);
    if (!Number.isFinite(durationNumber) || durationNumber < 1 || durationNumber > 600) {
      nextErrors.duration = 'Enter a duration from 1 to 600 minutes.';
    }

    const caloriesNumber = Number(calories);
    if (!Number.isFinite(caloriesNumber) || caloriesNumber < 1 || caloriesNumber > 5000) {
      nextErrors.calories = 'Enter calories from 1 to 5,000 kcal.';
    }

    let heartRate: number | undefined;
    if (avgHr.trim() !== '') {
      const hrNumber = Number(avgHr);
      if (!Number.isFinite(hrNumber) || hrNumber < 40 || hrNumber > 230) {
        nextErrors.avgHr = 'Enter a heart rate from 40 to 230 bpm.';
      } else {
        heartRate = Math.round(hrNumber);
      }
    }

    let distanceKm: number | undefined;
    if (hasDistance) {
      const distanceValue = Number(distance);
      if (!Number.isFinite(distanceValue) || distanceValue <= 0 || distanceValue > 500) {
        nextErrors.distance = 'Enter a distance above 0 km (maximum 500).';
      } else {
        distanceKm = Math.round(distanceValue * 100) / 100;
      }
    }

    let builtExercises: StrengthExercise[] | undefined;
    if (isStrength) {
      const valid: StrengthExercise[] = [];
      let rowError = '';

      for (const row of exercises) {
        const hasAnyInput = row.weightKg.trim() !== '' || row.reps.trim() !== '';
        if (!hasAnyInput) continue;
        const weightNumber = Number(row.weightKg);
        const repsNumber = Number(row.reps);

        if (!Number.isFinite(weightNumber) || weightNumber <= 0 || weightNumber > 1000) {
          rowError = 'Enter a weight above 0 kg (maximum 1,000) for each lift.';
          break;
        }
        if (
          !Number.isFinite(repsNumber) ||
          !Number.isInteger(repsNumber) ||
          repsNumber < 1 ||
          repsNumber > 100
        ) {
          rowError = 'Enter whole reps from 1 to 100 for each lift.';
          break;
        }
        const definition = EXERCISES.find((exercise) => exercise.name === row.name);
        if (!definition) {
          rowError = 'Choose an exercise for each lift.';
          break;
        }
        valid.push({
          name: definition.name,
          muscleGroup: definition.muscleGroup,
          weightKg: Math.round(weightNumber * 10) / 10,
          reps: repsNumber,
        });
      }

      if (rowError) {
        nextErrors.exercises = rowError;
      } else if (valid.length === 0) {
        nextErrors.exercises = 'Add at least one exercise with a weight and reps.';
      } else {
        builtExercises = valid;
      }
    }

    if (Object.keys(nextErrors).some((key) => nextErrors[key])) {
      setErrors(nextErrors);
      return;
    }

    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `workout-${Date.now()}`;

    const workout: Workout = {
      id,
      type,
      title: title.trim() || DEFAULT_TITLES[type],
      date,
      durationMin: Math.round(durationNumber),
      calories: Math.round(caloriesNumber),
      createdAt: new Date().toISOString(),
      ...(heartRate !== undefined ? { avgHr: heartRate } : {}),
      ...(distanceKm !== undefined ? { distanceKm } : {}),
      ...(builtExercises ? { exercises: builtExercises } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };

    onSave(workout);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={preset ? 'Log this session' : 'Log a workout'}
      subtitle={
        preset
          ? 'Check the details from your plan, then save them to your training log.'
          : 'Add a session to your training log and weekly totals.'
      }
      width="wide"
    >
      <form className="workout-form" onSubmit={handleSubmit} noValidate>
        <fieldset className="form-section type-section">
          <legend>Activity type</legend>
          <div className="type-grid">
            {WORKOUT_TYPES.map((option) => {
              const meta = WORKOUT_META[option];
              const Icon = meta.icon;
              return (
                <label
                  key={option}
                  className={`type-option ${type === option ? 'is-active' : ''}`}
                >
                  <input
                    type="radio"
                    name="workout-type"
                    value={option}
                    checked={type === option}
                    onChange={() => {
                      setType(option);
                      setErrors({});
                    }}
                    className="sr-only"
                  />
                  <Icon size={21} strokeWidth={2.1} aria-hidden="true" />
                  <span>{option}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="form-grid two">
          <div className="field">
            <label htmlFor="workout-title">
              Workout name <span className="optional">Optional</span>
            </label>
            <input
              id="workout-title"
              className="text-input"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={`e.g. ${DEFAULT_TITLES[type]}`}
              maxLength={60}
            />
          </div>
          <div className="field">
            <label htmlFor="workout-date">Date</label>
            <input
              id="workout-date"
              className="text-input"
              type="date"
              min={minDate}
              max={today}
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                if (errors.date) setErrors((current) => ({ ...current, date: '' }));
              }}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'workout-date-error' : undefined}
            />
            <FieldError id="workout-date-error" message={errors.date} />
          </div>
        </div>

        <div className="form-grid three">
          <div className="field">
            <label htmlFor="workout-duration">Duration (min)</label>
            <input
              id="workout-duration"
              className="text-input"
              type="number"
              inputMode="numeric"
              min="1"
              max="600"
              step="1"
              placeholder="45"
              value={duration}
              onChange={(event) => {
                setDuration(event.target.value);
                if (errors.duration) setErrors((current) => ({ ...current, duration: '' }));
              }}
              aria-invalid={Boolean(errors.duration)}
              aria-describedby={errors.duration ? 'workout-duration-error' : undefined}
            />
            <FieldError id="workout-duration-error" message={errors.duration} />
          </div>
          <div className="field">
            <label htmlFor="workout-calories">Calories (kcal)</label>
            <input
              id="workout-calories"
              className="text-input"
              type="number"
              inputMode="numeric"
              min="1"
              max="5000"
              step="1"
              placeholder="350"
              value={calories}
              onChange={(event) => {
                setCalories(event.target.value);
                if (errors.calories) setErrors((current) => ({ ...current, calories: '' }));
              }}
              aria-invalid={Boolean(errors.calories)}
              aria-describedby={errors.calories ? 'workout-calories-error' : undefined}
            />
            <FieldError id="workout-calories-error" message={errors.calories} />
          </div>
          <div className="field">
            <label htmlFor="workout-hr">
              Avg heart rate <span className="optional">Optional</span>
            </label>
            <div className="input-with-suffix">
              <input
                id="workout-hr"
                type="number"
                inputMode="numeric"
                min="40"
                max="230"
                step="1"
                placeholder="135"
                value={avgHr}
                onChange={(event) => {
                  setAvgHr(event.target.value);
                  if (errors.avgHr) setErrors((current) => ({ ...current, avgHr: '' }));
                }}
                aria-invalid={Boolean(errors.avgHr)}
                aria-describedby={errors.avgHr ? 'workout-hr-error' : undefined}
              />
              <span>bpm</span>
            </div>
            <FieldError id="workout-hr-error" message={errors.avgHr} />
          </div>
        </div>

        {hasDistance && (
          <div className="field distance-field">
            <label htmlFor="workout-distance">Distance</label>
            <div className={`input-with-suffix ${errors.distance ? 'has-error' : ''}`}>
              <input
                id="workout-distance"
                type="number"
                inputMode="decimal"
                min="0.01"
                max="500"
                step="0.01"
                placeholder={type === 'Cycle' ? '24.0' : type === 'Swim' ? '1.5' : '5.0'}
                value={distance}
                onChange={(event) => {
                  setDistance(event.target.value);
                  if (errors.distance) setErrors((current) => ({ ...current, distance: '' }));
                }}
                aria-invalid={Boolean(errors.distance)}
                aria-describedby={
                  errors.distance
                    ? 'workout-distance-error'
                    : distanceHelper
                      ? 'workout-distance-help'
                      : undefined
                }
              />
              <span>km</span>
            </div>
            {distanceHelper && (
              <p id="workout-distance-help" className="field-help">
                {distanceHelper}
              </p>
            )}
            <FieldError id="workout-distance-error" message={errors.distance} />
          </div>
        )}

        {isStrength && (
          <div className="form-section exercises-section">
            <div className="exercises-head">
              <div>
                <span className="section-label">Main lifts</span>
                <p>Use the best set from each exercise.</p>
              </div>
              <span className="optional">Weight in kg</span>
            </div>

            <div className={`exercise-table ${errors.exercises ? 'has-error' : ''}`}>
              <div className="exercise-head" aria-hidden="true">
                <span>Exercise</span>
                <span>Weight</span>
                <span>Reps</span>
                <span />
              </div>
              {exercises.map((row, index) => (
                <div className="exercise-row" key={row.key}>
                  <div className="exercise-select">
                    <select
                      className="text-input"
                      aria-label={`Exercise ${index + 1}`}
                      value={row.name}
                      onChange={(event) => updateExercise(row.key, 'name', event.target.value)}
                    >
                      {EXERCISES.map((exercise) => (
                        <option key={exercise.name} value={exercise.name}>
                          {exercise.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    className="text-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="1000"
                    step="0.5"
                    placeholder="kg"
                    aria-label={`Weight in kilograms for exercise ${index + 1}`}
                    value={row.weightKg}
                    onChange={(event) =>
                      updateExercise(row.key, 'weightKg', event.target.value)
                    }
                  />
                  <input
                    className="text-input"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="100"
                    step="1"
                    placeholder="reps"
                    aria-label={`Reps for exercise ${index + 1}`}
                    value={row.reps}
                    onChange={(event) => updateExercise(row.key, 'reps', event.target.value)}
                  />
                  <button
                    type="button"
                    className="icon-btn exercise-remove"
                    onClick={() => removeExercise(row.key)}
                    disabled={exercises.length === 1}
                    aria-label={`Remove exercise ${index + 1}`}
                    title={
                      exercises.length === 1 ? 'A strength session needs one lift' : 'Remove exercise'
                    }
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            <FieldError id="workout-exercises-error" message={errors.exercises} />

            <div className="exercise-actions">
              <button
                type="button"
                className="text-btn"
                onClick={addExercise}
                disabled={exercises.length >= 6}
              >
                <Plus size={15} aria-hidden="true" />
                Add another exercise
              </button>
              <span>Up to 6 lifts per session</span>
            </div>
          </div>
        )}

        <div className="field">
          <label htmlFor="workout-notes">
            Notes <span className="optional">Optional</span>
          </label>
          <textarea
            id="workout-notes"
            className="text-input"
            rows={2}
            maxLength={240}
            placeholder="How did it feel? Anything to remember for next time?"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            <Check size={17} aria-hidden="true" />
            Save workout
          </button>
        </div>
      </form>
    </Modal>
  );
}

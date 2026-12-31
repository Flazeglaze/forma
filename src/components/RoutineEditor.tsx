import { useEffect, useState, type FormEvent } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2, X } from 'lucide-react';
import type { CustomExercise, Routine, RoutineExercise } from '../types';
import { createRoutineExercise, uid } from '../lib/training';
import { ExerciseBrowser } from './ExerciseBrowser';
import { Sheet } from './Sheet';

interface RoutineEditorProps {
  open: boolean;
  routine: Routine | null;
  customExercises: CustomExercise[];
  onClose: () => void;
  onSave: (routine: Routine) => void;
}

function parseNumber(raw: string): number {
  return raw.trim() === '' ? Number.NaN : Number(raw);
}

export function RoutineEditor({
  open,
  routine,
  customExercises,
  onClose,
  onSave,
}: RoutineEditorProps) {
  const [name, setName] = useState('');
  const [draft, setDraft] = useState<RoutineExercise[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [nameError, setNameError] = useState('');
  const [generalError, setGeneralError] = useState('');
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setName(routine?.name ?? '');
    setDraft(routine ? routine.exercises.map((exercise) => ({ ...exercise })) : []);
    setPickerOpen(false);
    setNameError('');
    setGeneralError('');
    setItemErrors({});
  }, [open, routine]);

  function updateExercise(id: string, patch: Partial<RoutineExercise>) {
    setDraft((previous) =>
      previous.map((exercise) => (exercise.id === id ? { ...exercise, ...patch } : exercise)),
    );
    setItemErrors((previous) => {
      if (!(id in previous)) return previous;
      const next = { ...previous };
      delete next[id];
      return next;
    });
    if (generalError) setGeneralError('');
  }

  function moveExercise(index: number, direction: -1 | 1) {
    setDraft((previous) => {
      const target = index + direction;
      if (target < 0 || target >= previous.length) return previous;
      const next = [...previous];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeExercise(id: string) {
    setDraft((previous) => previous.filter((exercise) => exercise.id !== id));
    setItemErrors((previous) => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim().replace(/\s+/g, ' ');
    let hasError = false;

    if (!trimmedName) {
      setNameError('Enter a routine name.');
      hasError = true;
    } else if (trimmedName.length > 60) {
      setNameError('Keep the name to 60 characters or fewer.');
      hasError = true;
    } else {
      setNameError('');
    }

    const nextItemErrors: Record<string, string> = {};
    let general = '';

    if (draft.length === 0) {
      general = 'Add at least one exercise to this routine.';
      hasError = true;
    } else {
      for (const exercise of draft) {
        let message = '';
        if (
          !Number.isInteger(exercise.targetSets) ||
          exercise.targetSets < 1 ||
          exercise.targetSets > 10
        ) {
          message = 'Sets must be a whole number from 1 to 10.';
        } else if (
          !Number.isInteger(exercise.repMin) ||
          exercise.repMin < 1 ||
          exercise.repMin > 100 ||
          !Number.isInteger(exercise.repMax) ||
          exercise.repMax < 1 ||
          exercise.repMax > 100
        ) {
          message = 'Reps must be whole numbers from 1 to 100.';
        } else if (exercise.repMax < exercise.repMin) {
          message = 'Max reps must be at least min reps.';
        } else if (
          !Number.isInteger(exercise.restSec) ||
          exercise.restSec < 0 ||
          exercise.restSec > 600
        ) {
          message = 'Rest must be a whole number from 0 to 600 seconds.';
        }

        if (message) {
          nextItemErrors[exercise.id] = message;
          if (!general) general = `${exercise.name}: ${message}`;
          hasError = true;
        }
      }
    }

    setItemErrors(nextItemErrors);
    setGeneralError(general);
    if (hasError) return;

    const now = new Date().toISOString();
    onSave({
      id: routine?.id ?? uid('routine'),
      name: trimmedName,
      exercises: draft.map((exercise) => ({ ...exercise })),
      createdAt: routine?.createdAt ?? now,
      updatedAt: now,
    });
  }

  return (
    <Sheet
      open={open}
      title={routine ? 'Edit routine' : 'New routine'}
      subtitle={
        routine
          ? 'Update exercises, target sets, rep ranges and rest.'
          : 'Give the routine a name, then add exercises from the library.'
      }
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="routine-form" className="btn btn-primary">
            Save routine
          </button>
        </>
      }
    >
      <form id="routine-form" className="routine-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="routine-name">Routine name</label>
          <input
            id="routine-name"
            className="text-input"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (nameError) setNameError('');
            }}
            placeholder="e.g. Push day"
            maxLength={60}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? 'routine-name-error' : undefined}
          />
          {nameError && (
            <p id="routine-name-error" className="form-error" role="alert">
              {nameError}
            </p>
          )}
        </div>

        <div className="editor-section">
          <div className="editor-section-head">
            <h3>Exercises</h3>
            <span>
              {draft.length} {draft.length === 1 ? 'exercise' : 'exercises'}
            </span>
          </div>

          {draft.length === 0 ? (
            <div className="editor-empty level2">
              <p>No exercises yet. Add one from the library below.</p>
            </div>
          ) : (
            <ul className="editor-exercise-list">
              {draft.map((exercise, index) => {
                const itemError = itemErrors[exercise.id];
                return (
                  <li
                    className={`level2 editor-exercise ${itemError ? 'has-error' : ''}`}
                    key={exercise.id}
                  >
                    <div className="editor-exercise-head">
                      <div className="editor-exercise-name">
                        <strong>{exercise.name}</strong>
                        <span className="pill">{exercise.muscleGroup}</span>
                      </div>
                      <div className="editor-exercise-tools">
                        <button
                          type="button"
                          className="icon-btn ghost btn-xs"
                          onClick={() => moveExercise(index, -1)}
                          disabled={index === 0}
                          aria-label={`Move ${exercise.name} up`}
                        >
                          <ChevronUp size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn ghost btn-xs"
                          onClick={() => moveExercise(index, 1)}
                          disabled={index === draft.length - 1}
                          aria-label={`Move ${exercise.name} down`}
                        >
                          <ChevronDown size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn ghost danger btn-xs"
                          onClick={() => removeExercise(exercise.id)}
                          aria-label={`Remove ${exercise.name}`}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="editor-fields">
                      <label className="mini-field">
                        <span>Sets</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={10}
                          step={1}
                          value={Number.isFinite(exercise.targetSets) ? exercise.targetSets : ''}
                          onChange={(event) =>
                            updateExercise(exercise.id, {
                              targetSets: parseNumber(event.target.value),
                            })
                          }
                          aria-label={`${exercise.name} target sets`}
                        />
                      </label>
                      <label className="mini-field">
                        <span>Reps min</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={100}
                          step={1}
                          value={Number.isFinite(exercise.repMin) ? exercise.repMin : ''}
                          onChange={(event) =>
                            updateExercise(exercise.id, {
                              repMin: parseNumber(event.target.value),
                            })
                          }
                          aria-label={`${exercise.name} minimum reps`}
                        />
                      </label>
                      <label className="mini-field">
                        <span>Reps max</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={100}
                          step={1}
                          value={Number.isFinite(exercise.repMax) ? exercise.repMax : ''}
                          onChange={(event) =>
                            updateExercise(exercise.id, {
                              repMax: parseNumber(event.target.value),
                            })
                          }
                          aria-label={`${exercise.name} maximum reps`}
                        />
                      </label>
                      <label className="mini-field">
                        <span>Rest (s)</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={600}
                          step={5}
                          value={Number.isFinite(exercise.restSec) ? exercise.restSec : ''}
                          onChange={(event) =>
                            updateExercise(exercise.id, {
                              restSec: parseNumber(event.target.value),
                            })
                          }
                          aria-label={`${exercise.name} rest in seconds`}
                        />
                      </label>
                    </div>
                    {itemError && (
                      <p className="form-error" role="alert">
                        {itemError}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {generalError && (
            <p className="form-error editor-general-error" role="alert">
              {generalError}
            </p>
          )}

          <button
            type="button"
            className="btn btn-secondary add-exercise-toggle"
            onClick={() => setPickerOpen((value) => !value)}
            aria-expanded={pickerOpen}
          >
            {pickerOpen ? <X size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
            {pickerOpen ? 'Done adding' : 'Add exercise'}
          </button>

          {pickerOpen && (
            <div className="editor-picker">
              <p className="picker-hint">
                New exercises start with 3 sets, 8–12 reps and 90 seconds rest. Adjust them above.
              </p>
              <ExerciseBrowser
                mode="picker"
                customExercises={customExercises}
                pickedNames={draft.map((exercise) => exercise.name)}
                onPick={(exercise) => {
                  setDraft((previous) => [
                    ...previous,
                    createRoutineExercise(exercise.name, exercise.muscleGroup),
                  ]);
                  setGeneralError('');
                }}
              />
            </div>
          )}
        </div>
      </form>
    </Sheet>
  );
}

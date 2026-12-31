import { useMemo, useState, type FormEvent } from 'react';
import { Check, Plus, Search, Trash2, X } from 'lucide-react';
import { EXERCISES, MUSCLE_GROUPS } from '../catalog';
import type { CustomExercise, MuscleGroup } from '../types';
import { searchExercises, type LibraryExercise } from '../lib/training';

interface ExerciseBrowserProps {
  customExercises: CustomExercise[];
  mode: 'library' | 'picker';
  pickedNames?: string[];
  onPick?: (exercise: LibraryExercise) => void;
  onAddCustom?: (name: string, muscleGroup: MuscleGroup) => void;
  onRemoveCustom?: (customId: string) => void;
}

export function ExerciseBrowser({
  customExercises,
  mode,
  pickedNames = [],
  onPick,
  onAddCustom,
  onRemoveCustom,
}: ExerciseBrowserProps) {
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'All'>('All');
  const [addingCustom, setAddingCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customGroup, setCustomGroup] = useState<MuscleGroup>('Chest');
  const [customError, setCustomError] = useState('');

  const results = useMemo(
    () => searchExercises(EXERCISES, customExercises, search, muscle),
    [customExercises, muscle, search],
  );

  const pickedSet = useMemo(
    () => new Set(pickedNames.map((name) => name.toLowerCase())),
    [pickedNames],
  );

  const totalCount = EXERCISES.length + customExercises.length;
  const hasFilter = search.trim().length > 0 || muscle !== 'All';

  function clearFilters() {
    setSearch('');
    setMuscle('All');
  }

  function handleAddCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = customName.trim().replace(/\s+/g, ' ');
    if (!name) {
      setCustomError('Enter an exercise name.');
      return;
    }
    if (name.length > 60) {
      setCustomError('Keep the name to 60 characters or fewer.');
      return;
    }
    const existingNames = [
      ...EXERCISES.map((exercise) => exercise.name.toLowerCase()),
      ...customExercises.map((exercise) => exercise.name.toLowerCase()),
    ];
    if (existingNames.includes(name.toLowerCase())) {
      setCustomError(`“${name}” is already in the library.`);
      return;
    }
    onAddCustom?.(name, customGroup);
    setCustomName('');
    setCustomGroup('Chest');
    setCustomError('');
    setAddingCustom(false);
    setSearch('');
    setMuscle('All');
  }

  return (
    <div className="exercise-browser">
      {mode === 'library' && (
        <div className="library-custom-bar">
          <p className="browser-count">
            {totalCount} exercises
            {customExercises.length > 0 ? ` · ${customExercises.length} custom` : ''}
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setAddingCustom((open) => !open);
              setCustomError('');
            }}
            aria-expanded={addingCustom}
          >
            {addingCustom ? <X size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
            {addingCustom ? 'Close' : 'Add custom'}
          </button>
        </div>
      )}

      {mode === 'library' && addingCustom && (
        <form className="custom-form level2" onSubmit={handleAddCustom} noValidate>
          <div className="field">
            <label htmlFor="custom-exercise-name">Exercise name</label>
            <input
              id="custom-exercise-name"
              className="text-input"
              type="text"
              value={customName}
              onChange={(event) => {
                setCustomName(event.target.value);
                if (customError) setCustomError('');
              }}
              placeholder="e.g. Landmine press"
              maxLength={60}
              autoFocus
              aria-invalid={Boolean(customError)}
              aria-describedby={customError ? 'custom-exercise-error' : undefined}
            />
          </div>
          <div className="field">
            <label htmlFor="custom-exercise-group">Muscle group</label>
            <span className="select-wrap">
              <select
                id="custom-exercise-group"
                value={customGroup}
                onChange={(event) => setCustomGroup(event.target.value as MuscleGroup)}
              >
                {MUSCLE_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </span>
          </div>
          <div className="custom-form-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setAddingCustom(false);
                setCustomName('');
                setCustomError('');
              }}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={15} aria-hidden="true" />
              Add exercise
            </button>
          </div>
          {customError && (
            <p id="custom-exercise-error" className="form-error" role="alert">
              {customError}
            </p>
          )}
        </form>
      )}

      <label className="search-field">
        <Search size={17} aria-hidden="true" />
        <span className="sr-only">Search exercises</span>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search exercises"
        />
        {search && (
          <button
            type="button"
            className="search-clear"
            onClick={() => setSearch('')}
            aria-label="Clear exercise search"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </label>

      <div className="chip-row" role="group" aria-label="Filter exercises by muscle group">
        <button
          type="button"
          className={`chip ${muscle === 'All' ? 'is-active' : ''}`}
          aria-pressed={muscle === 'All'}
          onClick={() => setMuscle('All')}
        >
          All
        </button>
        {MUSCLE_GROUPS.map((group) => (
          <button
            key={group}
            type="button"
            className={`chip ${muscle === group ? 'is-active' : ''}`}
            aria-pressed={muscle === group}
            onClick={() => setMuscle(group)}
          >
            {group}
          </button>
        ))}
      </div>

      {results.length > 0 ? (
        <ul className="exercise-browser-list level2" aria-live="polite">
          {results.map((exercise) => {
            const key = `${exercise.isCustom ? 'custom' : 'builtin'}-${exercise.name}`;
            const isPicked = pickedSet.has(exercise.name.toLowerCase());
            return (
              <li className="browser-row" key={key}>
                <div className="browser-info">
                  <strong>{exercise.name}</strong>
                  <span className="pill">{exercise.muscleGroup}</span>
                  {exercise.isCustom && <span className="pill is-accent">Custom</span>}
                </div>
                {mode === 'picker' && (
                  <button
                    type="button"
                    className={`pick-btn ${isPicked ? 'is-added' : ''}`}
                    disabled={isPicked}
                    onClick={() => onPick?.(exercise)}
                    aria-label={isPicked ? `${exercise.name} is already added` : `Add ${exercise.name}`}
                  >
                    {isPicked ? (
                      <Check size={15} strokeWidth={2.6} aria-hidden="true" />
                    ) : (
                      <Plus size={15} strokeWidth={2.6} aria-hidden="true" />
                    )}
                    <span>{isPicked ? 'Added' : 'Add'}</span>
                  </button>
                )}
                {mode === 'library' && exercise.isCustom && exercise.customId && (
                  <button
                    type="button"
                    className="icon-btn ghost danger"
                    onClick={() => onRemoveCustom?.(exercise.customId as string)}
                    aria-label={`Delete custom exercise ${exercise.name}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="browser-empty level2">
          <strong>No exercises match.</strong>
          <p>
            {search.trim()
              ? `Nothing matches “${search.trim()}”${muscle !== 'All' ? ` in ${muscle}` : ''}. Try another name or clear the filter.`
              : `No exercises in ${muscle} yet. Add a custom exercise or choose another group.`}
          </p>
          {hasFilter && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
              Clear search and filter
            </button>
          )}
        </div>
      )}
    </div>
  );
}

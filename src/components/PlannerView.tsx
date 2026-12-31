import { useState } from 'react';
import {
  CalendarRange,
  ChevronDown,
  ChevronUp,
  ListPlus,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { AppState, MuscleGroup, Routine, WeekdayKey } from '../types';
import {
  formatRest,
  repRangeLabel,
  routineMuscles,
  routineSetCount,
  weekdayKeyFor,
  WEEKDAYS,
} from '../lib/training';
import { ExerciseBrowser } from './ExerciseBrowser';
import { RoutineEditor } from './RoutineEditor';

interface PlannerViewProps {
  state: AppState;
  today: string;
  onSaveRoutine: (routine: Routine) => void;
  onDeleteRoutine: (routineId: string) => void;
  onMoveRoutine: (routineId: string, direction: -1 | 1) => void;
  onAssignDay: (day: WeekdayKey, routineId: string | null) => void;
  onAddCustomExercise: (name: string, muscleGroup: MuscleGroup) => void;
  onRemoveCustomExercise: (customId: string) => void;
  onStartRoutine: (routine: Routine) => void;
}

type PlannerTab = 'routines' | 'schedule' | 'library';

const PLANNER_TABS: { id: PlannerTab; label: string }[] = [
  { id: 'routines', label: 'Routines' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'library', label: 'Exercises' },
];

export function PlannerView({
  state,
  today,
  onSaveRoutine,
  onDeleteRoutine,
  onMoveRoutine,
  onAssignDay,
  onAddCustomExercise,
  onRemoveCustomExercise,
  onStartRoutine,
}: PlannerViewProps) {
  const [tab, setTab] = useState<PlannerTab>('routines');
  const [editor, setEditor] = useState<{ open: boolean; routine: Routine | null }>({
    open: false,
    routine: null,
  });

  const todayKey = weekdayKeyFor(today);
  const plannedDays = WEEKDAYS.filter((day) => {
    const assigned = state.schedule[day.key];
    return assigned !== null && state.routines.some((routine) => routine.id === assigned);
  }).length;
  const restDays = 7 - plannedDays;

  function closeEditor() {
    setEditor({ open: false, routine: null });
  }

  function handleSave(routine: Routine) {
    onSaveRoutine(routine);
    closeEditor();
  }

  return (
    <div className="view planner-view">
      <header className="page-head">
        <h1 className="display-title">Planner</h1>
        <p className="page-subtitle">Build routines, plan your week and manage exercises.</p>
      </header>

      <div className="segmented planner-tabs" role="group" aria-label="Planner sections">
        {PLANNER_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'is-active' : ''}
            aria-pressed={tab === item.id}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="planner-panel" key={tab}>
        {tab === 'routines' && (
          <>
            {state.routines.length === 0 ? (
              <section className="glass-card empty-card">
                <span className="empty-icon" aria-hidden="true">
                  <ListPlus size={24} />
                </span>
                <h2>No routines yet</h2>
                <p>
                  Build a split like Push, Pull and Legs. Add exercises, then set target sets,
                  rep ranges and rest for each one.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setEditor({ open: true, routine: null })}
                >
                  <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
                  Create your first routine
                </button>
              </section>
            ) : (
              <>
                <div className="section-bar">
                  <p className="section-count">
                    {state.routines.length} {state.routines.length === 1 ? 'routine' : 'routines'}
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setEditor({ open: true, routine: null })}
                  >
                    <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
                    New routine
                  </button>
                </div>

                <div className="routine-list">
                  {state.routines.map((routine, index) => {
                    const muscles = routineMuscles(routine);
                    const totalSets = routineSetCount(routine);
                    return (
                      <article className="glass-card routine-card" key={routine.id}>
                        <header className="routine-head">
                          <div className="routine-title-wrap">
                            <h2 className="card-title">{routine.name}</h2>
                            <p className="card-sub">
                              {routine.exercises.length}{' '}
                              {routine.exercises.length === 1 ? 'exercise' : 'exercises'} ·{' '}
                              {totalSets} target {totalSets === 1 ? 'set' : 'sets'}
                            </p>
                          </div>
                          <div
                            className="reorder-group"
                            role="group"
                            aria-label={`Reorder ${routine.name}`}
                          >
                            <button
                              type="button"
                              className="icon-btn ghost btn-xs"
                              disabled={index === 0}
                              onClick={() => onMoveRoutine(routine.id, -1)}
                              aria-label={`Move ${routine.name} up`}
                            >
                              <ChevronUp size={18} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="icon-btn ghost btn-xs"
                              disabled={index === state.routines.length - 1}
                              onClick={() => onMoveRoutine(routine.id, 1)}
                              aria-label={`Move ${routine.name} down`}
                            >
                              <ChevronDown size={18} aria-hidden="true" />
                            </button>
                          </div>
                        </header>

                        {muscles.length > 0 && (
                          <div className="routine-tags">
                            {muscles.map((group) => (
                              <span className="pill" key={group}>
                                {group}
                              </span>
                            ))}
                          </div>
                        )}

                        <ul className="routine-exercise-list">
                          {routine.exercises.map((exercise) => (
                            <li className="level2 routine-exercise-row" key={exercise.id}>
                              <div className="routine-exercise-info">
                                <strong>{exercise.name}</strong>
                                <span>{exercise.muscleGroup}</span>
                              </div>
                              <span className="routine-exercise-target">
                                {exercise.targetSets} × {repRangeLabel(exercise.repMin, exercise.repMax)} ·{' '}
                                {formatRest(exercise.restSec)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <footer className="routine-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onStartRoutine(routine)}
                          >
                            <Play size={15} fill="currentColor" aria-hidden="true" />
                            Start
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setEditor({ open: true, routine })}
                          >
                            <Pencil size={15} aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            className="icon-btn ghost danger routine-delete"
                            onClick={() => onDeleteRoutine(routine.id)}
                            aria-label={`Delete ${routine.name}`}
                          >
                            <Trash2 size={17} aria-hidden="true" />
                          </button>
                        </footer>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}

        {tab === 'schedule' && (
          <>
            {state.routines.length === 0 ? (
              <section className="glass-card empty-card">
                <span className="empty-icon" aria-hidden="true">
                  <CalendarRange size={24} />
                </span>
                <h2>Schedule needs a routine</h2>
                <p>Create a routine first. Then assign it to any day of the week here.</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setTab('routines')}
                >
                  Go to routines
                </button>
              </section>
            ) : (
              <section className="glass-card schedule-card" aria-labelledby="weekly-schedule-title">
                <header className="card-head">
                  <div>
                    <h2 id="weekly-schedule-title" className="card-title">
                      Weekly schedule
                    </h2>
                    <p className="card-sub">Assign a routine to each day. Changes save right away.</p>
                  </div>
                </header>

                <div className="schedule-list">
                  {WEEKDAYS.map((day) => {
                    const assignedId = state.schedule[day.key];
                    const assignedRoutine =
                      state.routines.find((routine) => routine.id === assignedId) ?? null;
                    const isToday = day.key === todayKey;
                    return (
                      <div
                        className={`level2 schedule-row ${isToday ? 'is-today' : ''}`}
                        key={day.key}
                      >
                        <div className="schedule-day">
                          <strong>{day.short}</strong>
                          {isToday && <span className="pill is-accent">Today</span>}
                        </div>
                        <span className="select-wrap schedule-select">
                          <select
                            value={assignedRoutine ? assignedRoutine.id : ''}
                            onChange={(event) => onAssignDay(day.key, event.target.value || null)}
                            aria-label={`${day.label} routine`}
                          >
                            <option value="">Rest day</option>
                            {state.routines.map((routine) => (
                              <option key={routine.id} value={routine.id}>
                                {routine.name}
                              </option>
                            ))}
                          </select>
                          <ChevronDown size={16} aria-hidden="true" />
                        </span>
                      </div>
                    );
                  })}
                </div>

                <p className="schedule-summary">
                  {plannedDays} of 7 days planned · {restDays} rest{' '}
                  {restDays === 1 ? 'day' : 'days'}
                </p>
              </section>
            )}
          </>
        )}

        {tab === 'library' && (
          <section className="glass-card library-card" aria-labelledby="exercise-library-title">
            <header className="card-head">
              <div>
                <h2 id="exercise-library-title" className="card-title">
                  Exercise library
                </h2>
                <p className="card-sub">Search built-in exercises or add your own.</p>
              </div>
            </header>
            <ExerciseBrowser
              mode="library"
              customExercises={state.customExercises}
              onAddCustom={onAddCustomExercise}
              onRemoveCustom={onRemoveCustomExercise}
            />
          </section>
        )}
      </div>

      <RoutineEditor
        open={editor.open}
        routine={editor.routine}
        customExercises={state.customExercises}
        onClose={closeEditor}
        onSave={handleSave}
      />
    </div>
  );
}

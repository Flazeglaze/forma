import { useMemo, useState } from 'react';
import { CalendarDays, Clock, Dumbbell, FileText, Flame, Plus, Search, Upload, X } from 'lucide-react';
import type { AppState, PlanSession, Workout, WorkoutFilter } from '../types';
import { workoutCategory } from '../catalog';
import { formatDuration, formatShortDate, mondayOf } from '../lib/date';
import { formatInt } from '../lib/format';
import { sortWorkouts } from '../lib/metrics';
import { WorkoutPlanCard } from './WorkoutPlanCard';
import { WorkoutRow } from './WorkoutRow';

interface WorkoutsViewProps {
  state: AppState;
  today: string;
  onDeleteWorkout: (workout: Workout) => void;
  onImportPlan: () => void;
  onEditPlan: () => void;
  onRemovePlan: () => void;
  onLogPlanSession: (session: PlanSession) => void;
  onLogWorkout: () => void;
}

const FILTERS: WorkoutFilter[] = ['All', 'Strength', 'Cardio', 'Mobility'];
const PAGE_SIZE = 10;

export function WorkoutsView({
  state,
  today,
  onDeleteWorkout,
  onImportPlan,
  onEditPlan,
  onRemovePlan,
  onLogPlanSession,
  onLogWorkout,
}: WorkoutsViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<WorkoutFilter>('All');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const summary = useMemo(() => {
    const weekStart = mondayOf(today);
    const weekWorkouts = state.workouts.filter(
      (workout) => workout.date >= weekStart && workout.date <= today,
    );
    return {
      weekStart,
      sessions: weekWorkouts.length,
      minutes: weekWorkouts.reduce((total, workout) => total + workout.durationMin, 0),
      calories: weekWorkouts.reduce((total, workout) => total + workout.calories, 0),
    };
  }, [state.workouts, today]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sortWorkouts(state.workouts).filter((workout) => {
      const matchesFilter = filter === 'All' || workoutCategory(workout.type) === filter;
      if (!matchesFilter) return false;
      if (!query) return true;
      const haystack = [
        workout.title,
        workout.type,
        workout.notes ?? '',
        ...(workout.exercises?.map((exercise) => exercise.name) ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [filter, search, state.workouts]);

  const visible = filtered.slice(0, visibleCount);
  const hasActiveFilter = search.trim().length > 0 || filter !== 'All';

  function clearFilters() {
    setSearch('');
    setFilter('All');
    setVisibleCount(PAGE_SIZE);
  }

  const emptyTitle =
    state.workouts.length === 0
      ? 'No workouts yet'
      : 'No sessions match your search';
  const emptyText =
    state.workouts.length === 0
      ? 'Log your first session to start your training history. It will appear here.'
      : 'Try another word, or clear the search and filters to see every session.';

  return (
    <div className="view-enter">
      <section className="card summary-ribbon" aria-label="This week in workouts">
        <div className="summary-ribbon-title">
          <span className="summary-ribbon-icon" aria-hidden="true">
            <CalendarDays size={21} />
          </span>
          <div>
            <strong>This week so far</strong>
            <span>
              {formatShortDate(summary.weekStart)} – {formatShortDate(today)}
            </span>
          </div>
        </div>
        <div className="summary-ribbon-metrics">
          <div>
            <span className="footer-label">
              <Dumbbell size={13} aria-hidden="true" /> Sessions
            </span>
            <strong>{summary.sessions}</strong>
          </div>
          <div>
            <span className="footer-label">
              <Clock size={13} aria-hidden="true" /> Active time
            </span>
            <strong>{formatDuration(summary.minutes)}</strong>
          </div>
          <div>
            <span className="footer-label">
              <Flame size={13} aria-hidden="true" /> Energy
            </span>
            <strong>{formatInt(summary.calories)} kcal</strong>
          </div>
        </div>
      </section>

      {state.plan ? (
        <WorkoutPlanCard
          plan={state.plan}
          onImport={onImportPlan}
          onEdit={onEditPlan}
          onRemove={onRemovePlan}
          onLogSession={onLogPlanSession}
        />
      ) : (
        <section className="card plan-empty-card" aria-labelledby="plan-empty-title">
          <span className="plan-icon" aria-hidden="true">
            <FileText size={22} />
          </span>
          <div className="plan-empty-copy">
            <p className="card-kicker">Workout plan</p>
            <h2 id="plan-empty-title" className="card-title">
              Bring your own plan
            </h2>
            <p>
              Upload a text-based PDF. Forma pulls out the days, exercises, sets and reps so
              you can follow the plan here and log sessions from it.
            </p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onImportPlan}>
            <Upload size={16} aria-hidden="true" />
            Import PDF
          </button>
        </section>
      )}

      <section className="card workouts-list-card" aria-labelledby="workouts-list-title">
        <div className="workouts-toolbar">
          <div>
            <h2 id="workouts-list-title" className="card-title">
              Training log
            </h2>
            <p className="card-sub" aria-live="polite">
              {filtered.length} {filtered.length === 1 ? 'session' : 'sessions'}
              {search.trim() ? ` matching “${search.trim()}”` : ''}
            </p>
          </div>
          <label className="search-box">
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">Search workouts</span>
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search sessions or exercises"
            />
            {search && (
              <button
                type="button"
                className="search-clear"
                onClick={() => {
                  setSearch('');
                  setVisibleCount(PAGE_SIZE);
                }}
                aria-label="Clear search"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </label>
        </div>

        <div className="workouts-toolbar-row">
          <div className="filter-chips" role="group" aria-label="Filter workouts by type">
            {FILTERS.map((option) => (
              <button
                key={option}
                type="button"
                className={`filter-chip ${filter === option ? 'is-active' : ''}`}
                aria-pressed={filter === option}
                onClick={() => {
                  setFilter(option);
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                {option}
              </button>
            ))}
          </div>
          {hasActiveFilter && (
            <button type="button" className="text-btn" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        {visible.length > 0 ? (
          <ul className="workout-list is-full">
            {visible.map((workout) => (
              <WorkoutRow
                key={workout.id}
                workout={workout}
                onDelete={onDeleteWorkout}
              />
            ))}
          </ul>
        ) : (
          <div className="empty-state empty-state-roomy">
            <span className="empty-icon">
              {state.workouts.length === 0 ? (
                <Dumbbell size={24} aria-hidden="true" />
              ) : (
                <Search size={24} aria-hidden="true" />
              )}
            </span>
            <h3>{emptyTitle}</h3>
            <p>{emptyText}</p>
            {state.workouts.length === 0 ? (
              <button type="button" className="btn btn-primary" onClick={onLogWorkout}>
                <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
                Log your first workout
              </button>
            ) : (
              hasActiveFilter && (
                <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                  Clear search and filters
                </button>
              )
            )}
          </div>
        )}

        {filtered.length > visible.length && (
          <div className="load-more">
            <span>
              Showing {visible.length} of {filtered.length} sessions
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            >
              Show {Math.min(PAGE_SIZE, filtered.length - visible.length)} more
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

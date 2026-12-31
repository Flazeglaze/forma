import { useMemo, useState } from 'react';
import {
  Bike,
  CalendarDays,
  Dumbbell,
  Flame,
  Footprints,
  PersonStanding,
  Play,
  Waves,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import type { AppState, WeightUnit, WorkoutType } from '../types';
import type { SaveStatus } from '../data';
import type { BackupData } from '../lib/backup';
import { DataManagementCard } from './DataManagementCard';
import { addDays, formatLongDate, formatShortDate } from '../lib/date';
import { formatInt } from '../lib/format';
import {
  formatVolume,
  getMuscleVolume,
  getWeeklySummary,
  getWorkoutStreak,
  routineMuscles,
  routineSetCount,
  sessionStats,
  weekdayLabelFor,
  weekdayKeyFor,
  workoutStrengthSets,
  workoutVolume,
} from '../lib/training';
import { convertVolumeKg } from '../lib/units';

interface DashboardViewProps {
  state: AppState;
  today: string;
  unit: WeightUnit;
  saveStatus: SaveStatus;
  onStartToday: () => void;
  onExportBackup: () => boolean;
  onImportBackup: (data: BackupData, mode: 'merge' | 'replace') => void;
  onClearData: () => void;
}

const WORKOUT_ICONS: Record<WorkoutType, LucideIcon> = {
  Strength: Dumbbell,
  Run: Footprints,
  Cycle: Bike,
  Swim: Waves,
  HIIT: Flame,
  Walk: PersonStanding,
  Mobility: Wind,
};

function greetingForNow(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardView({
  state,
  today,
  unit,
  saveStatus,
  onStartToday,
  onExportBackup,
  onImportBackup,
  onClearData,
}: DashboardViewProps) {
  const [range, setRange] = useState<7 | 30>(7);
  const unitWord = unit === 'kg' ? 'kilograms' : 'pounds';
  const displayVolume = (kg: number) => Math.round(convertVolumeKg(kg, unit));

  const weekly = useMemo(() => getWeeklySummary(state.workouts, today), [state.workouts, today]);
  const streak = useMemo(() => getWorkoutStreak(state.workouts, today), [state.workouts, today]);

  const muscleRows = useMemo(() => {
    const from = addDays(today, -(range - 1));
    return getMuscleVolume(state.workouts, from, today);
  }, [range, state.workouts, today]);

  const recentWorkouts = useMemo(
    () =>
      [...state.workouts]
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) ||
            (b.createdAt ?? '').localeCompare(a.createdAt ?? ''),
        )
        .slice(0, 5),
    [state.workouts],
  );

  const todayKey = weekdayKeyFor(today);
  const todayRoutine =
    state.routines.find((routine) => routine.id === state.schedule[todayKey]) ?? null;
  const activeSession = state.activeSession;
  const activeStats = activeSession ? sessionStats(activeSession) : null;

  const maxMuscleVolume = Math.max(0, ...muscleRows.map((row) => row.volumeKg));
  const totalMuscleVolume = muscleRows.reduce((total, row) => total + row.volumeKg, 0);
  const totalMuscleSets = muscleRows.reduce((total, row) => total + row.sets, 0);

  const heroTitle = activeSession
    ? activeSession.title
    : todayRoutine
      ? todayRoutine.name
      : 'Rest day, or your call.';

  const heroMeta = activeSession
    ? `${activeStats?.doneSets ?? 0} ${activeStats?.doneSets === 1 ? 'set' : 'sets'} logged · session in progress`
    : todayRoutine
      ? `${todayRoutine.exercises.length} ${todayRoutine.exercises.length === 1 ? 'exercise' : 'exercises'} · ${routineSetCount(todayRoutine)} sets${routineMuscles(todayRoutine).length ? ` · ${routineMuscles(todayRoutine).join(' / ')}` : ''}`
      : state.routines.length > 0
        ? `No routine is scheduled for ${weekdayLabelFor(today)}. Pick one or rest.`
        : 'Create a routine in Planner, or start with a quick empty workout.';

  return (
    <div className="view dashboard-view">
      <header className="page-head">
        <h1 className="display-title">{greetingForNow()}.</h1>
        <p className="page-subtitle">{formatLongDate(today)}</p>
      </header>

      <div className="dash-top">
        <section className="glass-card hero-card" aria-labelledby="today-session-title">
          <div className="hero-top">
            <span className="status-pill">
              <CalendarDays size={13} aria-hidden="true" />
              {weekdayLabelFor(today)}
            </span>
            {activeSession && (
              <span className="status-pill is-live">
                <span className="live-dot" aria-hidden="true" />
                In progress
              </span>
            )}
          </div>
          <h2 id="today-session-title" className="hero-title">
            {heroTitle}
          </h2>
          <p className="hero-meta">{heroMeta}</p>

          <button type="button" className="start-cta" onClick={onStartToday}>
            <span className="start-cta-copy">
              <span className="start-cta-title">Start Today&apos;s Workout</span>
              <span className="start-cta-sub">
                {activeSession
                  ? 'Resume where you left off'
                  : todayRoutine
                    ? 'Begin your scheduled session'
                    : 'Choose a routine or start empty'}
              </span>
            </span>
            <span className="start-cta-icon" aria-hidden="true">
              <Play size={20} fill="currentColor" />
            </span>
          </button>
        </section>

        <div className="kpi-grid" role="group" aria-label="Training totals">
          <article className="glass-card kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">Weekly volume</span>
              <span className="kpi-icon" aria-hidden="true">
                <Dumbbell size={17} strokeWidth={2.2} />
              </span>
            </div>
            <div className="kpi-value">
              <span className="kpi-number">{formatInt(displayVolume(weekly.volumeKg))}</span>
              <span className="kpi-unit">{unit}</span>
            </div>
            <p className="kpi-foot">
              {weekly.sets > 0
                ? `${weekly.sets} ${weekly.sets === 1 ? 'set' : 'sets'} this week`
                : 'No sets logged yet'}
            </p>
            <p
              className={`kpi-note ${
                weekly.deltaPct === null
                  ? ''
                  : weekly.deltaPct >= 0
                    ? 'is-up'
                    : 'is-down'
              }`}
            >
              {weekly.deltaPct === null
                ? 'Volume counts weight × reps'
                : `${weekly.deltaPct >= 0 ? '+' : '−'}${Math.abs(weekly.deltaPct)}% vs last week`}
            </p>
          </article>

          <article className="glass-card kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">Workout streak</span>
              <span className="kpi-icon kpi-icon-cyan" aria-hidden="true">
                <Flame size={17} strokeWidth={2.2} />
              </span>
            </div>
            <div className="kpi-value">
              <span className="kpi-number">{streak.current}</span>
              <span className="kpi-unit">{streak.current === 1 ? 'day' : 'days'}</span>
            </div>
            <p className="kpi-foot">
              {streak.trainedToday
                ? 'Trained today'
                : streak.current > 0
                  ? 'Train today to extend it'
                  : 'No streak yet'}
            </p>
            <p className="kpi-note">
              {streak.best > 0 ? `Best: ${streak.best} ${streak.best === 1 ? 'day' : 'days'}` : 'Every streak starts with one'}
            </p>
          </article>
        </div>
      </div>

      <div className="dash-lower">
        <section className="glass-card chart-card" aria-labelledby="muscle-volume-title">
          <header className="card-head">
            <div>
              <h2 id="muscle-volume-title" className="card-title">
                Muscle volume
              </h2>
              <p className="card-sub">Weight lifted by muscle group</p>
            </div>
            <div className="segmented" role="group" aria-label="Muscle volume period">
              <button
                type="button"
                className={range === 7 ? 'is-active' : ''}
                aria-pressed={range === 7}
                onClick={() => setRange(7)}
              >
                7 days
              </button>
              <button
                type="button"
                className={range === 30 ? 'is-active' : ''}
                aria-pressed={range === 30}
                onClick={() => setRange(30)}
              >
                30 days
              </button>
            </div>
          </header>

          {totalMuscleVolume > 0 ? (
            <>
              <div
                className="muscle-chart"
                role="img"
                aria-label={`Muscle volume over the last ${range} days: ${muscleRows
                  .map(
                    (row) =>
                      `${row.muscleGroup} ${formatInt(displayVolume(row.volumeKg))} ${unitWord}`,
                  )
                  .join(', ')}.`}
              >
                {muscleRows.map((row) => {
                  const ratio = maxMuscleVolume > 0 ? row.volumeKg / maxMuscleVolume : 0;
                  return (
                    <div className="muscle-row" key={row.muscleGroup}>
                      <span className="muscle-name">{row.muscleGroup}</span>
                      <span className="muscle-track" aria-hidden="true">
                        <span
                          className="muscle-fill"
                          style={{ transform: `scaleX(${Math.max(0, Math.min(1, ratio))})` }}
                        />
                      </span>
                      <span className="muscle-value">
                        {formatInt(displayVolume(row.volumeKg))} {unit}
                      </span>
                    </div>
                  );
                })}
              </div>
              <footer className="chart-foot">
                <span>{formatVolume(totalMuscleVolume, unit)} total</span>
                <span>
                  {totalMuscleSets} {totalMuscleSets === 1 ? 'set' : 'sets'}
                </span>
              </footer>
            </>
          ) : (
            <div className="chart-empty">
              <span className="empty-icon" aria-hidden="true">
                <Dumbbell size={22} />
              </span>
              <div>
                <strong>No volume yet</strong>
                <p>Log a weighted set in Workout Log. Your muscle groups will show up here.</p>
              </div>
            </div>
          )}
        </section>

        <section className="glass-card history-card" aria-labelledby="recent-workouts-title">
          <header className="card-head">
            <div>
              <h2 id="recent-workouts-title" className="card-title">
                Recent workouts
              </h2>
              <p className="card-sub">
                {state.workouts.length > 0
                  ? `${state.workouts.length} ${state.workouts.length === 1 ? 'session' : 'sessions'} saved`
                  : 'Your training history'}
              </p>
            </div>
          </header>

          {recentWorkouts.length > 0 ? (
            <ul className="history-list">
              {recentWorkouts.map((workout) => {
                const Icon = WORKOUT_ICONS[workout.type] ?? Dumbbell;
                const volume = workoutVolume(workout);
                const hasStrengthSets = workoutStrengthSets(workout).length > 0;
                return (
                  <li className="history-row" key={workout.id}>
                    <span className="history-icon" aria-hidden="true">
                      <Icon size={18} strokeWidth={2.1} />
                    </span>
                    <div className="history-main">
                      <strong>{workout.title}</strong>
                      <span>
                        {formatShortDate(workout.date)} · {workout.durationMin} min
                        {hasStrengthSets && volume > 0 ? ` · ${formatVolume(volume, unit)}` : ''}
                      </span>
                    </div>
                    <span className="pill history-type">{workout.type}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty-block">
              <span className="empty-icon" aria-hidden="true">
                <Dumbbell size={22} />
              </span>
              <div>
                <strong>No workouts yet</strong>
                <p>Finish a session and it lands here with its date, time and volume.</p>
              </div>
            </div>
          )}
        </section>
      </div>

      <DataManagementCard
        state={state}
        saveStatus={saveStatus}
        onExportBackup={onExportBackup}
        onImportBackup={onImportBackup}
        onClearData={onClearData}
      />
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Dumbbell,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { AppState, ViewId } from '../types';
import {
  addDays,
  formatShortDate,
  mondayOf,
  weekdayIndex,
  weekdayShort,
} from '../lib/date';
import { formatDecimal, formatInt, formatMinutes } from '../lib/format';
import {
  CALORIE_GOAL,
  WEEK_DISTANCE_GOAL,
  clamp,
  countWorkoutsInRange,
  getStrengthRecords,
  getWeekDays,
  getWindowDays,
  percentChange,
  sortWorkouts,
  sumDays,
  workoutDatesInRange,
} from '../lib/metrics';
import { ActivityBars, PrAreaChart, type ActivityPoint } from './charts';
import { DailyRings, ringCompletion, type RingItem } from './DailyRings';
import { GettingStarted } from './GettingStarted';
import { TrendPill } from './TrendPill';
import { WorkoutRow } from './WorkoutRow';

interface OverviewViewProps {
  state: AppState;
  today: string;
  onNavigate: (view: ViewId) => void;
  onEditGoals: () => void;
  onLogWorkout: () => void;
  onImportPlan: () => void;
}

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function OverviewView({
  state,
  today,
  onNavigate,
  onEditGoals,
  onLogWorkout,
  onImportPlan,
}: OverviewViewProps) {
  const [period, setPeriod] = useState<7 | 14>(7);

  const data = useMemo(() => {
    const todayDay = state.daily.find((day) => day.date === today) ?? state.daily[state.daily.length - 1];
    const weekStart = mondayOf(today);
    const weekEnd = addDays(weekStart, 6);
    const weekDays = getWeekDays(state.daily, today);
    const weekTotals = sumDays(weekDays);
    const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
    const workoutDates = workoutDatesInRange(state.workouts, weekStart, weekEnd);
    const workoutsThisWeek = countWorkoutsInRange(state.workouts, weekStart, weekEnd);
    const daysLeft = 6 - weekdayIndex(today);
    const dailyActiveTarget = Math.max(20, Math.round(state.goals.activeMinutes / 7));

    const ringItems: RingItem[] = [
      {
        label: 'Move',
        value: todayDay.calories,
        target: CALORIE_GOAL,
        unit: 'kcal',
        color: '#ff9474',
      },
      {
        label: 'Exercise',
        value: todayDay.activeMinutes,
        target: dailyActiveTarget,
        unit: 'min',
        color: '#ffffff',
      },
      {
        label: 'Steps',
        value: todayDay.steps,
        target: state.goals.steps,
        unit: '',
        color: '#d8f25b',
      },
    ];

    const activityDays = getWindowDays(state.daily, today, period);
    const previousDays = getWindowDays(state.daily, addDays(today, -period), period);
    const activityData: ActivityPoint[] = activityDays.map((day) => ({
      date: day.date,
      label: period === 7 ? weekdayShort(day.date) : formatShortDate(day.date),
      activeMinutes: day.activeMinutes,
      isToday: day.date === today,
    }));
    const activityAverage = Math.round(sumDays(activityDays).activeMinutes / period);
    const activityDelta = percentChange(
      sumDays(activityDays).activeMinutes,
      sumDays(previousDays).activeMinutes,
    );

    const hasTrainingData =
      state.workouts.length > 0 ||
      state.daily.some(
        (day) =>
          day.activeMinutes > 0 ||
          day.calories > 0 ||
          day.steps > 0 ||
          day.zones.some((minutes) => minutes > 0),
      );

    const recentWorkouts = sortWorkouts(state.workouts).slice(0, 5);
    const records = [...getStrengthRecords(state.workouts)].sort((a, b) => b.e1rm - a.e1rm);
    const topRecord = records[0];
    const stepGoalDays = weekDays.filter((day) => day.steps >= state.goals.steps).length;
    const stepsElapsed = Math.max(1, weekDays.length);
    const workoutDayNames = weekDates
      .filter((date) => workoutDates.has(date))
      .map((date) => weekdayShort(date));

    return {
      hasTrainingData,
      todayDay,
      weekDays,
      weekTotals,
      weekDates,
      workoutDates,
      workoutsThisWeek,
      daysLeft,
      dailyActiveTarget,
      ringItems,
      activityData,
      activityAverage,
      activityDelta,
      recentWorkouts,
      topRecord,
      stepGoalDays,
      stepsElapsed,
      workoutDayNames,
    };
  }, [period, state, today]);

  if (!data.hasTrainingData) {
    return (
      <GettingStarted
        state={state}
        onLogWorkout={onLogWorkout}
        onImportPlan={onImportPlan}
        onEditGoals={onEditGoals}
        onNavigate={onNavigate}
      />
    );
  }

  const completion = ringCompletion(data.ringItems);
  const heroMessage =
    completion >= 0.999
      ? 'All three daily goals are complete. Strong work.'
      : completion >= 0.78
        ? "You're close. A short walk or session will finish the day strong."
        : completion >= 0.48
          ? "You're over halfway there. Keep it steady."
          : 'A small session is enough to get the day moving.';

  const activeRatio = data.weekTotals.activeMinutes / state.goals.activeMinutes;
  const distanceRatio = data.weekTotals.distanceKm / WEEK_DISTANCE_GOAL;
  const stepsRatio = data.stepGoalDays / data.stepsElapsed;
  const daysLeftLabel =
    data.daysLeft === 0
      ? 'Final day'
      : `${data.daysLeft} day${data.daysLeft === 1 ? '' : 's'} left`;
  const goalMet = data.workoutsThisWeek >= state.goals.workouts;

  return (
    <div className="dashboard-grid view-enter">
      <section className="card hero-card span-7" aria-labelledby="home-hero-title">
        <div className="hero-top">
          <div>
            <p className="hero-kicker">Today&apos;s movement</p>
            <h2 id="home-hero-title" className="hero-title">
              One day, three wins.
            </h2>
          </div>
          <span className="hero-chip">{formatShortDate(today)}</span>
        </div>

        <div className="hero-body">
          <DailyRings items={data.ringItems} />
          <div className="hero-stats">
            {data.ringItems.map((item) => (
              <div className="hero-stat" key={item.label}>
                <span className="hero-dot" style={{ backgroundColor: item.color }} aria-hidden="true" />
                <div>
                  <span className="hero-stat-label">{item.label}</span>
                  <p className="hero-stat-value">
                    {formatInt(item.value)}
                    <span>
                      {' '}
                      / {formatInt(item.target)} {item.unit}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="hero-foot">
          <Sparkles size={16} aria-hidden="true" />
          <span>{heroMessage}</span>
        </div>
      </section>

      <section className="card week-card span-5" aria-labelledby="home-week-title">
        <header className="card-head">
          <div>
            <p className="card-kicker">Weekly goals</p>
            <h2 id="home-week-title" className="card-title">
              This week
            </h2>
          </div>
          <button type="button" className="text-btn" onClick={onEditGoals}>
            <SlidersHorizontal size={15} aria-hidden="true" />
            Edit goals
          </button>
        </header>

        <div className="week-workouts">
          <div>
            <div className="week-big">
              {data.workoutsThisWeek}
              <span>/{state.goals.workouts}</span>
            </div>
            <p>workouts logged</p>
          </div>
          <div className="week-side">
            <span className={`soft-badge ${goalMet ? 'is-success' : ''}`}>
              {goalMet && <Check size={13} aria-hidden="true" />}
              {goalMet ? 'Goal met' : daysLeftLabel}
            </span>
            <div
              className="week-pips"
              role="img"
              aria-label={`${data.workoutsThisWeek} workouts logged this week${
                data.workoutDayNames.length
                  ? ` on ${data.workoutDayNames.join(', ')}`
                  : ''
              }.`}
            >
              {data.weekDates.map((date, index) => {
                const done = data.workoutDates.has(date);
                const isToday = date === today;
                const isFuture = date > today;
                return (
                  <span
                    key={date}
                    aria-hidden="true"
                    className={`day-pip ${done ? 'is-done' : ''} ${isToday ? 'is-today' : ''} ${
                      isFuture ? 'is-future' : ''
                    }`}
                    title={`${weekdayShort(date)} ${formatShortDate(date)}${done ? ': workout logged' : ''}`}
                  >
                    {WEEKDAY_LETTERS[index]}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="goal-rows">
          <div className="goal-row">
            <div className="goal-row-head">
              <span>Active minutes</span>
              <strong>
                {formatInt(data.weekTotals.activeMinutes)} / {formatInt(state.goals.activeMinutes)} min
              </strong>
            </div>
            <div className="progress-track">
              <span style={{ width: `${clamp(activeRatio, 0, 1) * 100}%` }} />
            </div>
          </div>
          <div className="goal-row">
            <div className="goal-row-head">
              <span>Distance</span>
              <strong>
                {formatDecimal(data.weekTotals.distanceKm)} / {WEEK_DISTANCE_GOAL} km
              </strong>
            </div>
            <div className="progress-track is-clay">
              <span style={{ width: `${clamp(distanceRatio, 0, 1) * 100}%` }} />
            </div>
          </div>
          <div className="goal-row">
            <div className="goal-row-head">
              <span>Step-goal days</span>
              <strong>
                {data.stepGoalDays} of {data.stepsElapsed} days
              </strong>
            </div>
            <div className="progress-track is-lime">
              <span style={{ width: `${clamp(stepsRatio, 0, 1) * 100}%` }} />
            </div>
          </div>
        </div>
      </section>

      <section className="card chart-card span-12" aria-labelledby="home-rhythm-title">
        <header className="card-head">
          <div>
            <p className="card-kicker">Activity trend</p>
            <h2 id="home-rhythm-title" className="card-title">
              Training rhythm
            </h2>
            <p className="card-sub">
              Active minutes over the last {period} days. The dashed line is your daily pace.
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Chart period">
            <button
              type="button"
              className={period === 7 ? 'is-active' : ''}
              aria-pressed={period === 7}
              onClick={() => setPeriod(7)}
            >
              7 days
            </button>
            <button
              type="button"
              className={period === 14 ? 'is-active' : ''}
              aria-pressed={period === 14}
              onClick={() => setPeriod(14)}
            >
              14 days
            </button>
          </div>
        </header>

        <ActivityBars data={data.activityData} target={data.dailyActiveTarget} />

        <div className="chart-footer">
          <div>
            <span className="footer-label">Daily average</span>
            <strong>{formatMinutes(data.activityAverage)}</strong>
          </div>
          <div className="trend-block">
            <TrendPill delta={data.activityDelta} />
            <span>vs previous {period} days</span>
          </div>
        </div>
      </section>

      <section className="card recent-card span-8" aria-labelledby="home-recent-title">
        <header className="card-head">
          <div>
            <p className="card-kicker">Training log</p>
            <h2 id="home-recent-title" className="card-title">
              Recent workouts
            </h2>
          </div>
          <button type="button" className="text-btn" onClick={() => onNavigate('workouts')}>
            View all
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </header>

        {data.recentWorkouts.length > 0 ? (
          <ul className="workout-list">
            {data.recentWorkouts.map((workout) => (
              <WorkoutRow key={workout.id} workout={workout} compact />
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">
              <Dumbbell size={24} aria-hidden="true" />
            </span>
            <h3>No workouts yet</h3>
            <p>Add your first session and it will appear here.</p>
          </div>
        )}
      </section>

      <section className="card pr-card span-4" aria-labelledby="home-pr-title">
        <div className="pr-glow" aria-hidden="true" />
        <div className="pr-top">
          <span className="pr-icon">
            <Trophy size={18} aria-hidden="true" />
          </span>
          <p className="card-kicker on-dark">Top personal best</p>
        </div>

        {data.topRecord ? (
          <>
            <div className="pr-name-row">
              <h2 id="home-pr-title" className="card-title">
                {data.topRecord.name}
              </h2>
              <span className="pr-muscle">{data.topRecord.muscleGroup}</span>
            </div>
            <div className="pr-value">
              {formatDecimal(data.topRecord.e1rm)}
              <span>kg</span>
            </div>
            <p className="pr-sub">
              Estimated 1RM from {formatDecimal(data.topRecord.weightKg)} kg × {data.topRecord.reps}
            </p>
            <div className="pr-chart">
              <PrAreaChart history={data.topRecord.history} />
            </div>
            <div className="pr-foot">
              <TrendPill delta={data.topRecord.gain} suffix=" kg" digits={1} />
              <span>since your first logged set</span>
            </div>
            <button type="button" className="pr-link" onClick={() => onNavigate('records')}>
              All personal records
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </>
        ) : (
          <div className="pr-empty">
            <h2 id="home-pr-title" className="card-title">
              Your first record is waiting
            </h2>
            <p>Log a strength session with a main lift to start your personal best list.</p>
            <button type="button" className="pr-link" onClick={() => onNavigate('records')}>
              Open records
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

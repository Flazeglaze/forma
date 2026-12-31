import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Dumbbell,
  Footprints,
  Scale,
  SlidersHorizontal,
  Target,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import type { AppState } from '../types';
import { addDays, formatShortDate, mondayOf } from '../lib/date';
import { formatDecimal, formatInt, formatKg } from '../lib/format';
import {
  average,
  clamp,
  countWorkoutsInRange,
  getWeekDays,
  getWindowDays,
  percentChange,
  sumDays,
} from '../lib/metrics';
import { WeightAreaChart, type WeightPoint } from './charts';
import { TrendPill } from './TrendPill';

interface ProgressViewProps {
  state: AppState;
  today: string;
  onSaveWeight: (weightKg: number) => void;
  onEditGoals: () => void;
}

interface GoalItem {
  label: string;
  value: string;
  sub: string;
  ratio: number;
  icon: LucideIcon;
  tint: string;
  color: string;
}

export function ProgressView({
  state,
  today,
  onSaveWeight,
  onEditGoals,
}: ProgressViewProps) {
  const todayDay =
    state.daily.find((day) => day.date === today) ?? state.daily[state.daily.length - 1];
  const [period, setPeriod] = useState<30 | 90>(30);
  const [weightInput, setWeightInput] = useState(() =>
    todayDay.weightKg > 0 ? todayDay.weightKg.toFixed(1) : '',
  );
  const [weightError, setWeightError] = useState('');

  useEffect(() => {
    setWeightInput(todayDay.weightKg > 0 ? todayDay.weightKg.toFixed(1) : '');
  }, [todayDay.weightKg]);

  const data = useMemo(() => {
    const weightHistory = state.daily
      .filter((day) => day.weightKg > 0 && day.date <= today)
      .sort((a, b) => a.date.localeCompare(b.date));
    const hasWeight = weightHistory.length > 0;
    const startWeight = hasWeight ? weightHistory[0].weightKg : null;
    const latestWeight = hasWeight ? weightHistory[weightHistory.length - 1].weightKg : null;
    const currentWeight = latestWeight;
    const targetWeight = state.goals.targetWeight;
    const changeSinceStart =
      startWeight !== null && currentWeight !== null ? currentWeight - startWeight : null;
    const goalDelta = startWeight !== null ? startWeight - targetWeight : 0;
    const targetReached =
      currentWeight !== null &&
      (Math.abs(goalDelta) < 0.05
        ? Math.abs(currentWeight - targetWeight) < 0.05
        : goalDelta > 0
          ? currentWeight <= targetWeight
          : currentWeight >= targetWeight);
    const goalProgress =
      startWeight === null || currentWeight === null
        ? 0
        : targetReached
          ? 1
          : goalDelta === 0
            ? 0
            : clamp(
                (goalDelta > 0 ? startWeight - currentWeight : currentWeight - startWeight) /
                  Math.abs(goalDelta),
                0,
                1,
              );

    const weightDays = getWindowDays(
      state.daily.filter((day) => day.weightKg > 0),
      today,
      period,
    );
    const weightPoints: WeightPoint[] = weightDays.map((day) => ({
      date: day.date,
      label: formatShortDate(day.date),
      weightKg: day.weightKg,
    }));
    const periodAverage = weightDays.length > 0 ? average(weightDays.map((day) => day.weightKg)) : null;
    const periodChange =
      weightDays.length > 1
        ? weightDays[weightDays.length - 1].weightKg - weightDays[0].weightKg
        : null;

    const last7 = getWindowDays(state.daily, today, 7);
    const prior7 = getWindowDays(state.daily, addDays(today, -7), 7);
    const averageSteps = sumDays(last7).steps / 7;
    const priorAverageSteps = sumDays(prior7).steps / 7;
    const hasStepsData = state.daily.some((day) => day.steps > 0);
    const hasRecentSteps = last7.some((day) => day.steps > 0);
    const stepsDelta = hasRecentSteps ? percentChange(averageSteps, priorAverageSteps) : null;

    const weekDays = getWeekDays(state.daily, today);
    const weekTotals = sumDays(weekDays);
    const workoutsThisWeek = countWorkoutsInRange(state.workouts, mondayOf(today), today);

    const goalItems: GoalItem[] = [
      {
        label: 'Weekly workouts',
        value: `${workoutsThisWeek} of ${state.goals.workouts}`,
        sub: 'sessions logged this week',
        ratio: workoutsThisWeek / state.goals.workouts,
        icon: Dumbbell,
        tint: '#e8edff',
        color: '#3454e8',
      },
      {
        label: 'Active minutes',
        value: `${formatInt(weekTotals.activeMinutes)} of ${formatInt(state.goals.activeMinutes)}`,
        sub: 'minutes this week',
        ratio: weekTotals.activeMinutes / state.goals.activeMinutes,
        icon: Timer,
        tint: '#ffede6',
        color: '#d9552f',
      },
      {
        label: 'Daily steps',
        value: hasStepsData
          ? `${formatInt(averageSteps)} of ${formatInt(state.goals.steps)}`
          : `Goal ${formatInt(state.goals.steps)} steps`,
        sub: hasStepsData ? '7-day daily average' : 'Walks and runs with distance add steps',
        ratio: hasStepsData ? averageSteps / state.goals.steps : 0,
        icon: Footprints,
        tint: '#e1f4ee',
        color: '#0e8777',
      },
      {
        label: 'Goal weight',
        value:
          currentWeight !== null
            ? `${formatDecimal(currentWeight)} of ${formatDecimal(targetWeight)} kg`
            : `Target ${formatDecimal(targetWeight)} kg`,
        sub:
          currentWeight === null
            ? 'Log your first weight'
            : targetReached
              ? 'Target reached'
              : `${Math.round(goalProgress * 100)}% of the way there`,
        ratio: goalProgress,
        icon: Target,
        tint: '#fff4d9',
        color: '#8a6412',
      },
    ];

    return {
      hasWeight,
      startWeight,
      currentWeight,
      targetWeight,
      changeSinceStart,
      targetReached,
      goalProgress,
      weightPoints,
      periodAverage,
      periodChange,
      averageSteps,
      hasStepsData,
      hasRecentSteps,
      stepsDelta,
      goalItems,
    };
  }, [period, state, today]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(weightInput);
    if (!Number.isFinite(value) || value < 35 || value > 250) {
      setWeightError('Enter a weight between 35 and 250 kg.');
      return;
    }
    setWeightError('');
    onSaveWeight(Math.round(value * 10) / 10);
  }

  const toTarget =
    data.currentWeight !== null ? Math.abs(data.currentWeight - data.targetWeight) : null;

  return (
    <div className="view-enter">
      <div className="stat-row cols-3">
        <article className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Current weight</span>
            <span
              className="stat-icon"
              style={{ backgroundColor: '#e1f4ee', color: '#0e8777' }}
              aria-hidden="true"
            >
              <Scale size={19} strokeWidth={2.2} />
            </span>
          </div>
          <div className="stat-value">
            {data.currentWeight !== null ? formatDecimal(data.currentWeight) : '—'}
            <small>kg</small>
          </div>
          <div className="stat-foot">
            {data.currentWeight === null || data.changeSinceStart === null ? (
              <span>No weigh-ins yet</span>
            ) : (
              <>
                <TrendPill
                  delta={data.changeSinceStart}
                  suffix=" kg"
                  digits={1}
                  lowerIsBetter
                />
                <span>since you started</span>
              </>
            )}
          </div>
        </article>

        <article className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">To target</span>
            <span
              className="stat-icon"
              style={{ backgroundColor: '#fff4d9', color: '#8a6412' }}
              aria-hidden="true"
            >
              <Target size={19} strokeWidth={2.2} />
            </span>
          </div>
          <div className="stat-value">
            {toTarget === null
              ? '—'
              : data.targetReached
                ? '0.0'
                : formatDecimal(toTarget)}
            <small>kg</small>
          </div>
          <div className="stat-foot">
            {toTarget === null ? (
              <span>Log a weight to track this</span>
            ) : data.targetReached ? (
              <span className="soft-badge is-success">
                <Check size={13} aria-hidden="true" />
                Target reached
              </span>
            ) : (
              <span>Target weight {formatKg(data.targetWeight)}</span>
            )}
          </div>
        </article>

        <article className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Daily steps</span>
            <span
              className="stat-icon"
              style={{ backgroundColor: '#e8edff', color: '#3454e8' }}
              aria-hidden="true"
            >
              <Footprints size={19} strokeWidth={2.2} />
            </span>
          </div>
          <div className="stat-value">
            {data.hasRecentSteps ? formatInt(data.averageSteps) : '—'}
            <small>steps</small>
          </div>
          <div className="stat-foot">
            {data.hasRecentSteps ? (
              <>
                <TrendPill delta={data.stepsDelta} />
                <span>vs prior 7 days</span>
              </>
            ) : (
              <span>
                {data.hasStepsData ? 'No steps in the last 7 days' : 'No steps logged yet'}
              </span>
            )}
          </div>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="card chart-card span-8" aria-labelledby="progress-weight-title">
          <header className="card-head">
            <div>
              <p className="card-kicker">Body trend</p>
              <h2 id="progress-weight-title" className="card-title">
                Weight over time
              </h2>
              <p className="card-sub">
                Weigh-ins from the last {period} days. Look at the trend, not one day.
              </p>
            </div>
            <div className="segmented" role="group" aria-label="Weight chart period">
              <button
                type="button"
                className={period === 30 ? 'is-active' : ''}
                aria-pressed={period === 30}
                onClick={() => setPeriod(30)}
              >
                30 days
              </button>
              <button
                type="button"
                className={period === 90 ? 'is-active' : ''}
                aria-pressed={period === 90}
                onClick={() => setPeriod(90)}
              >
                90 days
              </button>
            </div>
          </header>

          {data.weightPoints.length >= 2 ? (
            <WeightAreaChart data={data.weightPoints} height={310} />
          ) : (
            <div className="chart-placeholder" style={{ minHeight: 310 }}>
              <span className="chart-placeholder-icon" aria-hidden="true">
                <Scale size={22} />
              </span>
              <strong>
                {data.weightPoints.length === 1
                  ? 'One weigh-in in this period'
                  : data.hasWeight
                    ? `No weigh-ins in the last ${period} days`
                    : 'No weigh-ins yet'}
              </strong>
              <p>
                {data.weightPoints.length === 1
                  ? 'Add another weigh-in on a different day to start your trend.'
                  : data.hasWeight
                    ? 'Switch to 90 days or log today\u2019s weight to see a point here.'
                    : `Log your weight in the check-in card. Your ${period}-day trend will appear here.`}
              </p>
            </div>
          )}

          <div className="chart-footer">
            <div>
              <span className="footer-label">{period}-day average</span>
              <strong>
                {data.periodAverage !== null ? formatKg(data.periodAverage) : '—'}
              </strong>
            </div>
            <div className="trend-block">
              {data.weightPoints.length > 1 && data.periodChange !== null ? (
                <>
                  <TrendPill
                    delta={data.periodChange}
                    suffix=" kg"
                    digits={1}
                    lowerIsBetter
                  />
                  <span>across this period</span>
                </>
              ) : (
                <span>
                  {data.weightPoints.length === 1
                    ? 'First weigh-in in this period saved.'
                    : 'Your trend starts with one weigh-in.'}
                </span>
              )}
            </div>
          </div>
        </section>

        <section className="card weight-log-card span-4" aria-labelledby="progress-log-title">
          <div className="weight-log-head">
            <span className="weight-log-icon" aria-hidden="true">
              <Scale size={22} />
            </span>
            <div>
              <p className="card-kicker">Today&apos;s check-in</p>
              <h2 id="progress-log-title" className="card-title">
                Log your weight
              </h2>
            </div>
          </div>

          <p className="weight-log-copy">
            {data.hasWeight
              ? 'Small daily changes are normal. Weigh in at the same time of day for a steadier trend.'
              : 'Add your first weigh-in to start your trend. You can update it any time.'}
          </p>

          <form className="weight-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="weight-input">Weight today</label>
            <div className="weight-input-row">
              <div className={`weight-input-wrap ${weightError ? 'has-error' : ''}`}>
                <input
                  id="weight-input"
                  type="number"
                  inputMode="decimal"
                  min="35"
                  max="250"
                  step="0.1"
                  placeholder="e.g. 75.0"
                  value={weightInput}
                  onChange={(event) => {
                    setWeightInput(event.target.value);
                    if (weightError) setWeightError('');
                  }}
                  aria-invalid={Boolean(weightError)}
                  aria-describedby={weightError ? 'weight-error' : undefined}
                />
                <span>kg</span>
              </div>
              <button type="submit" className="btn btn-primary">
                <Check size={17} aria-hidden="true" />
                Save
              </button>
            </div>
            {weightError && (
              <p id="weight-error" className="form-error" role="alert">
                {weightError}
              </p>
            )}
          </form>

          <div className="weight-goal-mini">
            <div className="goal-row-head">
              <span>Goal weight</span>
              <strong>{formatKg(data.targetWeight)}</strong>
            </div>
            <div className="progress-track is-teal">
              <span style={{ width: `${clamp(data.goalProgress, 0, 1) * 100}%` }} />
            </div>
            <span className="weight-goal-note">
              {data.currentWeight === null
                ? 'Log your first weight to start this goal.'
                : data.targetReached
                  ? 'You have reached your target.'
                  : `${formatDecimal(data.goalProgress * 100, 0)}% of the way there.`}
            </span>
          </div>

          <p className="weight-log-note">Weights are saved in this browser.</p>
        </section>

        <section className="card goal-check-card span-12" aria-labelledby="progress-goals-title">
          <header className="card-head">
            <div>
              <p className="card-kicker">Targets</p>
              <h2 id="progress-goals-title" className="card-title">
                Goal check
              </h2>
              <p className="card-sub">
                How your week and your weight goal are tracking right now.
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-small" onClick={onEditGoals}>
              <SlidersHorizontal size={15} aria-hidden="true" />
              Adjust goals
            </button>
          </header>

          <div className="goal-check-grid">
            {data.goalItems.map((item) => {
              const Icon = item.icon;
              return (
                <div className="goal-tile" key={item.label}>
                  <span
                    className="stat-icon"
                    style={{ backgroundColor: item.tint, color: item.color }}
                    aria-hidden="true"
                  >
                    <Icon size={19} strokeWidth={2.2} />
                  </span>
                  <div className="goal-tile-body">
                    <span className="goal-tile-label">{item.label}</span>
                    <strong className="goal-tile-value">{item.value}</strong>
                    <span className="goal-tile-sub">{item.sub}</span>
                    <div className="progress-track">
                      <span
                        style={{
                          width: `${clamp(item.ratio, 0, 1) * 100}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

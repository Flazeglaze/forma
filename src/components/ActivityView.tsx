import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Footprints,
  HeartPulse,
  MapPin,
  Plus,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import type { AppState } from '../types';
import {
  addDays,
  formatLongDate,
  formatShortDate,
  mondayOf,
  monthShort,
} from '../lib/date';
import { formatDecimal, formatInt, formatMinutes } from '../lib/format';
import {
  average,
  getWeekDays,
  getWindowDays,
  percentChange,
  sumDays,
} from '../lib/metrics';
import { StepsAreaChart, type StepPoint } from './charts';
import { TrendPill } from './TrendPill';

interface ActivityViewProps {
  state: AppState;
  today: string;
  onLogWorkout: () => void;
}

interface StatCard {
  label: string;
  value: string;
  unit: string;
  icon: LucideIcon;
  tint: string;
  color: string;
  delta: number | null;
  note?: string;
}

const ZONE_META = [
  { name: 'Light', range: 'Under 125 bpm', color: '#b7c5ff' },
  { name: 'Moderate', range: '125–144 bpm', color: '#7b93ff' },
  { name: 'Vigorous', range: '145–164 bpm', color: '#3858f4' },
  { name: 'Peak', range: '165+ bpm', color: '#14201c' },
];

const HEAT_LEVELS = [
  'level-0',
  'level-1',
  'level-2',
  'level-3',
  'level-4',
] as const;

function activityLevel(minutes: number): number {
  if (minutes < 20) return 0;
  if (minutes < 40) return 1;
  if (minutes < 60) return 2;
  if (minutes < 85) return 3;
  return 4;
}

export function ActivityView({ state, today, onLogWorkout }: ActivityViewProps) {
  const [stepPeriod, setStepPeriod] = useState<30 | 90>(30);

  const data = useMemo(() => {
    const last7 = getWindowDays(state.daily, today, 7);
    const prior7 = getWindowDays(state.daily, addDays(today, -7), 7);
    const current = sumDays(last7);
    const previous = sumDays(prior7);

    const currentSteps = current.steps / 7;
    const previousSteps = previous.steps / 7;
    const hasStepsData = state.daily.some((day) => day.steps > 0);
    const hasRecentSteps = current.steps > 0;
    const stepsNote = !hasStepsData
      ? 'Walks and runs with distance add steps'
      : !hasRecentSteps
        ? 'No steps logged in the last 7 days'
        : undefined;

    const stats: StatCard[] = [
      {
        label: 'Distance',
        value: formatDecimal(current.distanceKm),
        unit: 'km',
        icon: MapPin,
        tint: '#e8edff',
        color: '#3454e8',
        delta: percentChange(current.distanceKm, previous.distanceKm),
      },
      {
        label: 'Active minutes',
        value: formatInt(current.activeMinutes),
        unit: 'min',
        icon: Timer,
        tint: '#ffede6',
        color: '#d9552f',
        delta: percentChange(current.activeMinutes, previous.activeMinutes),
      },
      {
        label: 'Daily steps',
        value: hasRecentSteps ? formatInt(currentSteps) : '—',
        unit: 'steps',
        icon: Footprints,
        tint: '#e1f4ee',
        color: '#0e8777',
        delta: stepsNote ? null : percentChange(currentSteps, previousSteps),
        note: stepsNote,
      },
    ];

    const stepPoints = getWindowDays(state.daily, today, stepPeriod);
    const stepData: StepPoint[] = stepPoints.map((day) => ({
      date: day.date,
      label: formatShortDate(day.date),
      steps: day.steps,
    }));
    const stepAverage = Math.round(
      stepPoints.reduce((total, day) => total + day.steps, 0) / stepPeriod,
    );

    const zoneTotals = sumDays(last7).zones;
    const zoneTotalMinutes = zoneTotals.reduce((total, minutes) => total + minutes, 0);

    const currentWeekStart = mondayOf(today);
    const heatStart = addDays(currentWeekStart, -7 * 12);
    const dailyByDate = new Map(state.daily.map((day) => [day.date, day]));
    const weeks = Array.from({ length: 13 }, (_, weekIndex) => {
      const weekStart = addDays(heatStart, weekIndex * 7);
      const previousWeekStart = addDays(weekStart, -7);
      const monthLabel =
        weekIndex === 0 || monthShort(weekStart) !== monthShort(previousWeekStart)
          ? monthShort(weekStart)
          : '';
      const days = Array.from({ length: 7 }, (_, dayIndex) => {
        const date = addDays(weekStart, dayIndex);
        return {
          date,
          day: dailyByDate.get(date),
          isFuture: date > today,
          isToday: date === today,
        };
      });
      return { weekStart, monthLabel, days };
    });

    const trackedDays = weeks
      .flatMap((week) => week.days)
      .filter((entry) => !entry.isFuture && entry.day);
    const activeDays = trackedDays.filter((entry) => (entry.day?.activeMinutes ?? 0) >= 20).length;
    const stepGoalDays = trackedDays.filter(
      (entry) => (entry.day?.steps ?? 0) >= state.goals.steps,
    ).length;
    const heatAverage = Math.round(
      average(trackedDays.map((entry) => entry.day?.activeMinutes ?? 0)),
    );
    const heatTrackedCount = trackedDays.length;
    const weekActive = sumDays(getWeekDays(state.daily, today)).activeMinutes;
    const hasActivityData =
      state.workouts.length > 0 ||
      state.daily.some(
        (day) =>
          day.activeMinutes > 0 ||
          day.calories > 0 ||
          day.steps > 0 ||
          day.distanceKm > 0,
      );

    return {
      hasActivityData,
      hasStepsData,
      stats,
      stepData,
      stepAverage,
      zoneTotals,
      zoneTotalMinutes,
      weeks,
      activeDays,
      stepGoalDays,
      heatAverage,
      heatTrackedCount,
      weekActive,
    };
  }, [state, stepPeriod, today]);

  if (!data.hasActivityData) {
    return (
      <div className="view-enter">
        <section className="card empty-state empty-state-roomy">
          <span className="empty-icon">
            <Footprints size={26} aria-hidden="true" />
          </span>
          <h2>No activity yet</h2>
          <p>
            Log your first workout to see active minutes, distance and heart-rate zones here.
            Walks and runs with a distance also add steps.
          </p>
          <button type="button" className="btn btn-primary" onClick={onLogWorkout}>
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
            Log your first workout
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="view-enter">
      <div className="stat-row cols-3">
        {data.stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article className="card stat-card" key={stat.label}>
              <div className="stat-top">
                <span className="stat-label">{stat.label}</span>
                <span
                  className="stat-icon"
                  style={{ backgroundColor: stat.tint, color: stat.color }}
                  aria-hidden="true"
                >
                  <Icon size={19} strokeWidth={2.2} />
                </span>
              </div>
              <div className="stat-value">
                {stat.value}
                <small>{stat.unit}</small>
              </div>
              <div className="stat-foot">
                {stat.note ? (
                  <span>{stat.note}</span>
                ) : (
                  <>
                    <TrendPill delta={stat.delta} />
                    <span>vs prior 7 days</span>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="dashboard-grid">
        <section className="card chart-card span-12" aria-labelledby="activity-steps-title">
          <header className="card-head">
            <div>
              <p className="card-kicker">Movement</p>
              <h2 id="activity-steps-title" className="card-title">
                Daily steps
              </h2>
              <p className="card-sub">
                {data.hasStepsData
                  ? `Your daily goal is ${formatInt(state.goals.steps)} steps. The dashed line marks it.`
                  : `Your daily goal is ${formatInt(state.goals.steps)} steps. Log a walk or run with a distance to add steps.`}
              </p>
            </div>
            <div className="segmented" role="group" aria-label="Steps chart period">
              <button
                type="button"
                className={stepPeriod === 30 ? 'is-active' : ''}
                aria-pressed={stepPeriod === 30}
                onClick={() => setStepPeriod(30)}
              >
                30 days
              </button>
              <button
                type="button"
                className={stepPeriod === 90 ? 'is-active' : ''}
                aria-pressed={stepPeriod === 90}
                onClick={() => setStepPeriod(90)}
              >
                90 days
              </button>
            </div>
          </header>

          {data.hasStepsData ? (
            <StepsAreaChart data={data.stepData} goal={state.goals.steps} height={304} />
          ) : (
            <div className="chart-placeholder" style={{ minHeight: 304 }}>
              <span className="chart-placeholder-icon" aria-hidden="true">
                <Footprints size={22} />
              </span>
              <strong>No steps logged yet</strong>
              <p>
                Log a walk or run and add the distance. Forma turns that distance into steps for
                this chart.
              </p>
            </div>
          )}

          <div className="chart-footer">
            <div>
              <span className="footer-label">
                {data.hasStepsData ? `${stepPeriod}-day average` : 'Daily steps'}
              </span>
              <strong>
                {data.hasStepsData ? `${formatInt(data.stepAverage)} steps` : 'No steps yet'}
              </strong>
            </div>
            <div className="step-summary">
              <span className="soft-badge">
                <CalendarDays size={13} aria-hidden="true" />
                Weekly active minutes: {formatMinutes(data.weekActive)}
              </span>
            </div>
          </div>
        </section>

        <section className="card zones-card span-5" aria-labelledby="activity-zones-title">
          <header className="card-head">
            <div>
              <p className="card-kicker">Intensity</p>
              <h2 id="activity-zones-title" className="card-title">
                Heart-rate zones
              </h2>
              <p className="card-sub">Minutes in each zone over the last 7 days.</p>
            </div>
          </header>

          {data.zoneTotalMinutes > 0 ? (
            <>
              <div className="zone-stack" aria-hidden="true">
                {data.zoneTotals.map((minutes, index) => (
                  <span
                    key={ZONE_META[index].name}
                    style={{
                      width: `${(minutes / data.zoneTotalMinutes) * 100}%`,
                      backgroundColor: ZONE_META[index].color,
                    }}
                  />
                ))}
              </div>

              <ul className="zone-list">
                {data.zoneTotals.map((minutes, index) => {
                  const meta = ZONE_META[index];
                  const percent = Math.round((minutes / data.zoneTotalMinutes) * 100);
                  return (
                    <li key={meta.name}>
                      <span
                        className="zone-dot"
                        style={{ backgroundColor: meta.color }}
                        aria-hidden="true"
                      />
                      <div className="zone-info">
                        <strong>{meta.name}</strong>
                        <span>{meta.range}</span>
                      </div>
                      <div className="zone-bar" aria-hidden="true">
                        <span
                          style={{
                            width:
                              minutes > 0
                                ? `${Math.max(3, (minutes / data.zoneTotalMinutes) * 100)}%`
                                : '0%',
                            backgroundColor: meta.color,
                          }}
                        />
                      </div>
                      <div className="zone-value">
                        <strong>{minutes} min</strong>
                        <span>{percent}%</span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <p className="vital-note">
                Zones are estimated from the average heart rate of each session.
              </p>
            </>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">
                <HeartPulse size={24} aria-hidden="true" />
              </span>
              <h3>No heart-rate data yet</h3>
              <p>Log a workout in the last 7 days to see your estimated zones.</p>
            </div>
          )}
        </section>

        <section className="card heatmap-card span-7" aria-labelledby="activity-heat-title">
          <header className="card-head">
            <div>
              <p className="card-kicker">Consistency</p>
              <h2 id="activity-heat-title" className="card-title">
                Active days
              </h2>
              <p className="card-sub">
                Each square is a day from the last 13 weeks. Hover for details.
              </p>
            </div>
          </header>

          <div className="heatmap-layout">
            <div className="heatmap-scroll">
              <div className="heatmap-board">
                <div className="heat-days" aria-hidden="true">
                  <span />
                  <span>Mon</span>
                  <span />
                  <span>Wed</span>
                  <span />
                  <span>Fri</span>
                  <span />
                </div>
                <div className="heat-weeks">
                  {data.weeks.map((week) => (
                    <div className="heat-week" key={week.weekStart}>
                      <span className="heat-month" aria-hidden="true">
                        {week.monthLabel}
                      </span>
                      {week.days.map((entry) => {
                        if (entry.isFuture) {
                          return (
                            <span
                              key={entry.date}
                              className="heat-cell is-future"
                              aria-hidden="true"
                            />
                          );
                        }
                        const minutes = entry.day?.activeMinutes;
                        const level = activityLevel(minutes ?? 0);
                        const description = entry.day
                          ? `${formatLongDate(entry.date)}: ${minutes} active minutes`
                          : `${formatLongDate(entry.date)}: no activity data`;
                        return (
                          <span
                            key={entry.date}
                            role="img"
                            aria-label={description}
                            title={description}
                            className={`heat-cell ${HEAT_LEVELS[level]} ${
                              entry.isToday ? 'is-today' : ''
                            }`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="heat-stats">
              <div>
                <strong>
                  {data.activeDays}
                  <small> / {data.heatTrackedCount}</small>
                </strong>
                <span>Days with 20+ active minutes</span>
              </div>
              <div>
                <strong>
                  {data.heatAverage}
                  <small> min</small>
                </strong>
                <span>Daily average on tracked days</span>
              </div>
              <div>
                <strong>
                  {data.stepGoalDays}
                  <small> / {data.heatTrackedCount}</small>
                </strong>
                <span>Days at your step goal</span>
              </div>
            </div>
          </div>

          <div className="heat-legend" aria-label="Activity level legend">
            <span>Less</span>
            {HEAT_LEVELS.map((level) => (
              <i key={level} className={`heat-cell ${level}`} aria-hidden="true" />
            ))}
            <span>More</span>
          </div>
        </section>
      </div>
    </div>
  );
}

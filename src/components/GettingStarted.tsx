import { Check, Dumbbell, FileText, Lock, Scale, Target } from 'lucide-react';
import type { AppState, ViewId } from '../types';
import { formatInt, formatKg } from '../lib/format';

interface GettingStartedProps {
  state: AppState;
  onLogWorkout: () => void;
  onImportPlan: () => void;
  onEditGoals: () => void;
  onNavigate: (view: ViewId) => void;
}

export function GettingStarted({
  state,
  onLogWorkout,
  onImportPlan,
  onEditGoals,
  onNavigate,
}: GettingStartedProps) {
  const workoutCount = state.workouts.length;
  const hasWorkouts = workoutCount > 0;
  const latestWeight = [...state.daily]
    .filter((day) => day.weightKg > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .pop();
  const hasPlan = Boolean(state.plan);

  return (
    <div className="view-enter">
      <section className="card start-card" aria-labelledby="start-title">
        <div className="start-head">
          <p className="card-kicker">Welcome to Forma</p>
          <h2 id="start-title" className="start-title">
            Start with your own data.
          </h2>
          <p className="start-copy">
            This dashboard is empty on purpose. Log a workout, add your weight or import a
            plan. Your cards and charts fill in as you go.
          </p>
        </div>

        <div className="start-steps">
          <article className={`start-step ${hasWorkouts ? 'is-done' : ''}`}>
            <div className="start-step-top">
              <span
                className="start-step-icon"
                style={{ backgroundColor: '#e8edff', color: '#3454e8' }}
                aria-hidden="true"
              >
                <Dumbbell size={20} strokeWidth={2.2} />
              </span>
              <span className={`start-badge ${hasWorkouts ? 'is-done' : ''}`}>
                {hasWorkouts && <Check size={12} strokeWidth={2.8} aria-hidden="true" />}
                {hasWorkouts ? 'Done' : 'Step 1'}
              </span>
            </div>
            <h3>Log a workout</h3>
            <p>
              {hasWorkouts
                ? `You have logged ${workoutCount} ${workoutCount === 1 ? 'session' : 'sessions'}. Add another whenever you train.`
                : 'Choose an activity, add the time and calories. For strength, add your main lifts.'}
            </p>
            <button type="button" className="btn btn-primary btn-small" onClick={onLogWorkout}>
              {hasWorkouts ? 'Log another workout' : 'Log your first workout'}
            </button>
          </article>

          <article className={`start-step ${latestWeight ? 'is-done' : ''}`}>
            <div className="start-step-top">
              <span
                className="start-step-icon"
                style={{ backgroundColor: '#e1f4ee', color: '#0e8777' }}
                aria-hidden="true"
              >
                <Scale size={20} strokeWidth={2.2} />
              </span>
              <span className={`start-badge ${latestWeight ? 'is-done' : ''}`}>
                {latestWeight && <Check size={12} strokeWidth={2.8} aria-hidden="true" />}
                {latestWeight ? 'Done' : 'Step 2'}
              </span>
            </div>
            <h3>Add your weight</h3>
            <p>
              {latestWeight
                ? `Latest weigh-in: ${formatKg(latestWeight.weightKg)}. Update it whenever you like.`
                : 'One weigh-in starts your weight trend. You can update it any time.'}
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={() => onNavigate('progress')}
            >
              {latestWeight ? 'Update weight' : 'Add your weight'}
            </button>
          </article>

          <article className={`start-step ${hasPlan ? 'is-done' : ''}`}>
            <div className="start-step-top">
              <span
                className="start-step-icon"
                style={{ backgroundColor: '#ffede6', color: '#d9552f' }}
                aria-hidden="true"
              >
                <FileText size={20} strokeWidth={2.2} />
              </span>
              <span className={`start-badge ${hasPlan ? 'is-done' : ''}`}>
                {hasPlan && <Check size={12} strokeWidth={2.8} aria-hidden="true" />}
                {hasPlan ? 'Done' : 'Optional'}
              </span>
            </div>
            <h3>Import your plan</h3>
            <p>
              {state.plan
                ? `${state.plan.name} is saved in Workouts. You can edit days and exercises at any time.`
                : 'Upload a text PDF plan. Check the days and exercises, then save it. You can edit it later.'}
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={hasPlan ? () => onNavigate('workouts') : onImportPlan}
            >
              {hasPlan ? 'View plan' : 'Import PDF plan'}
            </button>
          </article>

          <article className="start-step">
            <div className="start-step-top">
              <span
                className="start-step-icon"
                style={{ backgroundColor: '#fff4d9', color: '#8a6412' }}
                aria-hidden="true"
              >
                <Target size={20} strokeWidth={2.2} />
              </span>
              <span className="start-badge">Suggested</span>
            </div>
            <h3>Set your goals</h3>
            <p>
              Suggested targets: {state.goals.workouts} workouts and{' '}
              {formatInt(state.goals.activeMinutes)} active minutes a week,{' '}
              {formatInt(state.goals.steps)} steps a day, and a target weight of{' '}
              {formatKg(state.goals.targetWeight)}.
            </p>
            <button type="button" className="btn btn-secondary btn-small" onClick={onEditGoals}>
              Adjust goals
            </button>
          </article>
        </div>

        <p className="start-foot">
          <Lock size={14} aria-hidden="true" />
          Your data stays in this browser.
        </p>
      </section>
    </div>
  );
}

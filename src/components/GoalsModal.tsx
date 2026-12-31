import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import type { Goals } from '../types';
import { Modal } from './Modal';

interface GoalsModalProps {
  open: boolean;
  goals: Goals;
  onClose: () => void;
  onSave: (goals: Goals) => void;
}

export function GoalsModal({ open, goals, onClose, onSave }: GoalsModalProps) {
  const [workouts, setWorkouts] = useState(String(goals.workouts));
  const [activeMinutes, setActiveMinutes] = useState(String(goals.activeMinutes));
  const [steps, setSteps] = useState(String(goals.steps));
  const [targetWeight, setTargetWeight] = useState(String(goals.targetWeight));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setWorkouts(String(goals.workouts));
    setActiveMinutes(String(goals.activeMinutes));
    setSteps(String(goals.steps));
    setTargetWeight(String(goals.targetWeight));
    setErrors({});
  }, [goals, open]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const workoutValue = Number(workouts);
    const minutesValue = Number(activeMinutes);
    const stepsValue = Number(steps);
    const weightValue = Number(targetWeight);

    if (!Number.isInteger(workoutValue) || workoutValue < 1 || workoutValue > 14) {
      nextErrors.workouts = 'Enter 1 to 14 workouts.';
    }
    if (!Number.isFinite(minutesValue) || minutesValue < 30 || minutesValue > 1500) {
      nextErrors.activeMinutes = 'Enter 30 to 1,500 minutes.';
    }
    if (!Number.isFinite(stepsValue) || stepsValue < 1000 || stepsValue > 50000) {
      nextErrors.steps = 'Enter 1,000 to 50,000 steps.';
    }
    if (!Number.isFinite(weightValue) || weightValue < 35 || weightValue > 250) {
      nextErrors.targetWeight = 'Enter 35 to 250 kg.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      workouts: Math.round(workoutValue),
      activeMinutes: Math.round(minutesValue),
      steps: Math.round(stepsValue / 50) * 50,
      targetWeight: Math.round(weightValue * 10) / 10,
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Adjust your goals"
      subtitle="These targets power your rings, weekly progress and goal check."
    >
      <form className="goals-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid two">
          <div className="field">
            <label htmlFor="goal-workouts">Workouts per week</label>
            <input
              id="goal-workouts"
              className="text-input"
              type="number"
              inputMode="numeric"
              min="1"
              max="14"
              step="1"
              value={workouts}
              onChange={(event) => {
                setWorkouts(event.target.value);
                if (errors.workouts) setErrors((current) => ({ ...current, workouts: '' }));
              }}
              aria-invalid={Boolean(errors.workouts)}
              aria-describedby={errors.workouts ? 'goal-workouts-error' : 'goal-workouts-help'}
            />
            <p id="goal-workouts-help" className="field-help">
              Sessions you want to complete each week.
            </p>
            {errors.workouts && (
              <p id="goal-workouts-error" className="form-error" role="alert">
                {errors.workouts}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="goal-minutes">Active minutes per week</label>
            <input
              id="goal-minutes"
              className="text-input"
              type="number"
              inputMode="numeric"
              min="30"
              max="1500"
              step="15"
              value={activeMinutes}
              onChange={(event) => {
                setActiveMinutes(event.target.value);
                if (errors.activeMinutes) {
                  setErrors((current) => ({ ...current, activeMinutes: '' }));
                }
              }}
              aria-invalid={Boolean(errors.activeMinutes)}
              aria-describedby={errors.activeMinutes ? 'goal-minutes-error' : 'goal-minutes-help'}
            />
            <p id="goal-minutes-help" className="field-help">
              Used for your weekly total and daily pace.
            </p>
            {errors.activeMinutes && (
              <p id="goal-minutes-error" className="form-error" role="alert">
                {errors.activeMinutes}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="goal-steps">Daily steps</label>
            <input
              id="goal-steps"
              className="text-input"
              type="number"
              inputMode="numeric"
              min="1000"
              max="50000"
              step="500"
              value={steps}
              onChange={(event) => {
                setSteps(event.target.value);
                if (errors.steps) setErrors((current) => ({ ...current, steps: '' }));
              }}
              aria-invalid={Boolean(errors.steps)}
              aria-describedby={errors.steps ? 'goal-steps-error' : 'goal-steps-help'}
            />
            <p id="goal-steps-help" className="field-help">
              Rounded to the nearest 50 steps.
            </p>
            {errors.steps && (
              <p id="goal-steps-error" className="form-error" role="alert">
                {errors.steps}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="goal-weight">Goal weight (kg)</label>
            <input
              id="goal-weight"
              className="text-input"
              type="number"
              inputMode="decimal"
              min="35"
              max="250"
              step="0.1"
              value={targetWeight}
              onChange={(event) => {
                setTargetWeight(event.target.value);
                if (errors.targetWeight) {
                  setErrors((current) => ({ ...current, targetWeight: '' }));
                }
              }}
              aria-invalid={Boolean(errors.targetWeight)}
              aria-describedby={
                errors.targetWeight ? 'goal-weight-error' : 'goal-weight-help'
              }
            />
            <p id="goal-weight-help" className="field-help">
              Shown on your weight trend and progress cards.
            </p>
            {errors.targetWeight && (
              <p id="goal-weight-error" className="form-error" role="alert">
                {errors.targetWeight}
              </p>
            )}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            <Check size={17} aria-hidden="true" />
            Save goals
          </button>
        </div>
      </form>
    </Modal>
  );
}

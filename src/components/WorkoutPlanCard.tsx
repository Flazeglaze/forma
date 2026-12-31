import { useState, type KeyboardEvent } from 'react';
import { FileText, Moon, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import type { PlanSession, WorkoutPlan } from '../types';
import { formatShortDate, isoFromDate } from '../lib/date';
import { countPlanExercises } from '../lib/plan';
import { WORKOUT_META } from './workoutMeta';

interface WorkoutPlanCardProps {
  plan: WorkoutPlan;
  onImport: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onLogSession: (session: PlanSession) => void;
}

function importedDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : formatShortDate(isoFromDate(date));
}

function sessionTitle(session: PlanSession): string {
  if (session.isRest) return 'Rest and recover';
  if (session.title && session.title !== session.dayLabel) return session.title;
  return session.title || 'Training session';
}

function panelHeading(session: PlanSession): string {
  if (session.dayLabel && session.title && session.title !== session.dayLabel) {
    return `${session.dayLabel}: ${session.title}`;
  }
  return session.dayLabel || session.title || 'Training session';
}

export function WorkoutPlanCard({
  plan,
  onImport,
  onEdit,
  onRemove,
  onLogSession,
}: WorkoutPlanCardProps) {
  const [selectedId, setSelectedId] = useState('');
  const selected = plan.sessions.find((session) => session.id === selectedId) ?? plan.sessions[0];
  const exerciseCount = countPlanExercises(plan);
  const dateLabel = importedDate(plan.importedAt);

  if (!selected) return null;

  const selectedMeta = WORKOUT_META[selected.type];
  const SelectedIcon = selectedMeta.icon;

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();

    let nextIndex = index;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (index + 1) % plan.sessions.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + plan.sessions.length) % plan.sessions.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = plan.sessions.length - 1;
    }

    const nextSession = plan.sessions[nextIndex];
    setSelectedId(nextSession.id);
    const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]',
    );
    tabs?.[nextIndex]?.focus();
  }

  return (
    <section className="card plan-card" aria-labelledby="plan-title">
      <header className="plan-head">
        <div className="plan-title-wrap">
          <span className="plan-icon" aria-hidden="true">
            <FileText size={22} />
          </span>
          <div>
            <p className="card-kicker">Imported plan</p>
            <h2 id="plan-title" className="card-title">
              {plan.name}
            </h2>
            <p className="card-sub plan-meta">
              {plan.sourceFileName} · {plan.sessions.length}{' '}
              {plan.sessions.length === 1 ? 'session' : 'sessions'} · {exerciseCount}{' '}
              {exerciseCount === 1 ? 'exercise' : 'exercises'}
              {dateLabel ? ` · Imported ${dateLabel}` : ''}
            </p>
          </div>
        </div>
        <div className="plan-actions">
          <button type="button" className="btn btn-secondary btn-small" onClick={onEdit}>
            <Pencil size={15} aria-hidden="true" />
            Edit plan
          </button>
          <button type="button" className="btn btn-secondary btn-small" onClick={onImport}>
            <Upload size={15} aria-hidden="true" />
            Replace PDF
          </button>
          <button
            type="button"
            className="icon-btn plan-remove"
            onClick={onRemove}
            aria-label={`Remove plan ${plan.name}`}
            title="Remove plan"
          >
            <Trash2 size={17} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="plan-body">
        <div className="plan-sessions" role="tablist" aria-label="Plan sessions" aria-orientation="vertical">
          {plan.sessions.map((session, index) => {
            const active = session.id === selected.id;
            const day = session.dayLabel || `Session ${index + 1}`;
            return (
              <button
                key={session.id}
                type="button"
                role="tab"
                id={`plan-tab-${session.id}`}
                aria-selected={active}
                aria-controls="plan-session-panel"
                tabIndex={active ? 0 : -1}
                className={`plan-session-tab ${active ? 'is-active' : ''}`}
                onClick={() => setSelectedId(session.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                <span className="plan-session-day">{day}</span>
                <strong>{sessionTitle(session)}</strong>
                <span className="plan-session-count">
                  {session.isRest
                    ? 'Rest day'
                    : `${session.exercises.length} ${
                        session.exercises.length === 1 ? 'exercise' : 'exercises'
                      }`}
                </span>
              </button>
            );
          })}
        </div>

        <div
          className="plan-detail"
          id="plan-session-panel"
          role="tabpanel"
          aria-labelledby={`plan-tab-${selected.id}`}
          tabIndex={0}
        >
          <div className="plan-detail-head">
            <div>
              <span
                className="plan-type-pill"
                style={
                  selected.isRest
                    ? { backgroundColor: '#e6f1ec', color: '#2f5b4b' }
                    : { backgroundColor: selectedMeta.tint, color: selectedMeta.color }
                }
              >
                {selected.isRest ? (
                  <Moon size={14} strokeWidth={2.2} aria-hidden="true" />
                ) : (
                  <SelectedIcon size={14} strokeWidth={2.2} aria-hidden="true" />
                )}
                {selected.isRest ? 'Recovery' : selected.type}
              </span>
              <h3>{panelHeading(selected)}</h3>
            </div>
            {!selected.isRest && selected.exercises.length > 0 && (
              <button
                type="button"
                className="btn btn-primary btn-small"
                onClick={() => onLogSession(selected)}
              >
                <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
                Log this session
              </button>
            )}
          </div>

          {selected.isRest ? (
            <div className="plan-rest">
              <span className="plan-rest-icon" aria-hidden="true">
                <Moon size={20} />
              </span>
              <div>
                <strong>Rest and recover</strong>
                <p>No training is planned for this day. Use it to recover and reset.</p>
              </div>
            </div>
          ) : selected.exercises.length > 0 ? (
            <div className="plan-exercise-table">
              <div className="plan-exercise-head" aria-hidden="true">
                <span>Exercise</span>
                <span>Sets</span>
                <span>Reps</span>
                <span>Load</span>
              </div>
              <ul>
                {selected.exercises.map((exercise) => (
                  <li className="plan-exercise-row" key={exercise.id}>
                    <span className="plan-ex-name">
                      {exercise.name}
                      {exercise.note && <small>{exercise.note}</small>}
                    </span>
                    <span className="plan-ex-sets" data-label="Sets">
                      {exercise.sets ?? '—'}
                    </span>
                    <span className="plan-ex-reps" data-label="Reps">
                      {exercise.reps ?? '—'}
                    </span>
                    <span className="plan-ex-load" data-label="Load">
                      {exercise.load ?? '—'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="plan-no-exercises">This session has no exercise details.</p>
          )}

          {selected.notes.length > 0 && (
            <div className="plan-notes">
              <strong>Notes from the PDF</strong>
              <ul>
                {selected.notes.map((note, index) => (
                  <li key={`${selected.id}-note-${index}`}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

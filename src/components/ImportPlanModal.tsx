import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  Check,
  CircleAlert,
  FileText,
  LoaderCircle,
  Lock,
  Moon,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PlanExercise, PlanSession, WorkoutPlan, WorkoutType } from '../types';
import { WORKOUT_TYPES } from '../catalog';
import {
  MAX_PDF_BYTES,
  normalizeEditedPlan,
  readWorkoutPlanFromPdf,
} from '../lib/plan';
import { Modal } from './Modal';

interface ImportPlanModalProps {
  open: boolean;
  mode?: 'import' | 'edit';
  initialPlan?: WorkoutPlan | null;
  existingPlanName?: string;
  onClose: () => void;
  onSave: (plan: WorkoutPlan) => void;
}

type ImportStage = 'upload' | 'parsing' | 'review';

function fallbackPlanName(fileName: string): string {
  const base = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return base ? base.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()).slice(0, 90) : 'Imported plan';
}

function copyPlan(plan: WorkoutPlan): WorkoutPlan {
  return {
    ...plan,
    sessions: plan.sessions.map((session) => ({
      ...session,
      exercises: session.exercises.map((exercise) => ({ ...exercise })),
      notes: [...session.notes],
    })),
  };
}

function makeLocalId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

function createBlankExercise(): PlanExercise {
  return {
    id: makeLocalId('exercise'),
    name: '',
    sets: 3,
    reps: '8',
    raw: '',
  };
}

function nextDayLabel(plan: WorkoutPlan): string {
  let highest = 0;
  for (const session of plan.sessions) {
    const match = session.dayLabel.trim().match(/^day\s+(\d+)$/i);
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  return `Day ${Math.max(highest, plan.sessions.length) + 1}`;
}

function createSession(plan: WorkoutPlan): PlanSession {
  return {
    id: makeLocalId('session'),
    dayLabel: nextDayLabel(plan),
    title: 'New session',
    type: 'Strength',
    exercises: [createBlankExercise()],
    notes: [],
  };
}

function sessionFieldKey(sessionId: string, field: string): string {
  return `session:${sessionId}:${field}`;
}

function exerciseFieldKey(sessionId: string, exerciseId: string, field: string): string {
  return `exercise:${sessionId}:${exerciseId}:${field}`;
}

function errorDomId(key: string): string {
  return `pdf-error-${key.replace(/[^a-z0-9]+/gi, '-')}`;
}

function validatePlan(plan: WorkoutPlan): Record<string, string> {
  const found: Record<string, string> = {};
  if (plan.sessions.length === 0) found.sessions = 'Add at least one session.';

  for (const session of plan.sessions) {
    if (!session.title.trim()) {
      found[sessionFieldKey(session.id, 'title')] = 'Enter a session name.';
    }
    if (session.isRest) continue;

    for (const exercise of session.exercises) {
      if (!exercise.name.trim()) {
        found[exerciseFieldKey(session.id, exercise.id, 'name')] = 'Enter a name.';
      }
      if (exercise.sets === null) {
        found[exerciseFieldKey(session.id, exercise.id, 'sets')] = 'Required.';
      } else if (!Number.isInteger(exercise.sets) || exercise.sets < 1 || exercise.sets > 20) {
        found[exerciseFieldKey(session.id, exercise.id, 'sets')] = 'Use 1–20.';
      }
      if (!exercise.reps || !exercise.reps.trim()) {
        found[exerciseFieldKey(session.id, exercise.id, 'reps')] = 'Required.';
      }
    }
  }

  return found;
}

export function ImportPlanModal({
  open,
  mode = 'import',
  initialPlan = null,
  existingPlanName,
  onClose,
  onSave,
}: ImportPlanModalProps) {
  const [stage, setStage] = useState<ImportStage>('upload');
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setErrors({});
    setIsDragging(false);
    if (mode === 'edit' && initialPlan) {
      setPlan(copyPlan(initialPlan));
      setStage('review');
      return;
    }
    setStage('upload');
    setPlan(null);
    if (inputRef.current) inputRef.current.value = '';
  }, [open, mode, initialPlan]);

  async function handleFile(file: File) {
    if (stage === 'parsing') return;
    setError('');
    setIsDragging(false);

    const looksLikePdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    if (!looksLikePdf) {
      setError('Choose a PDF file.');
      return;
    }
    if (file.size === 0) {
      setError('This file is empty. Choose a PDF with your workout plan.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError('This PDF is larger than 10 MB. Choose a smaller file.');
      return;
    }

    setStage('parsing');
    try {
      const parsed = await readWorkoutPlanFromPdf(file);
      setPlan(parsed);
      setErrors({});
      setStage('review');
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'This PDF could not be read. Try exporting it again as a text-based PDF.',
      );
      setStage('upload');
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void handleFile(file);
  }

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (stage !== 'parsing') setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (stage === 'parsing') return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    } else {
      setError('Drop a PDF file here.');
    }
  }

  function resetToUpload() {
    setStage('upload');
    setPlan(null);
    setError('');
    setErrors({});
    setIsDragging(false);
    if (inputRef.current) inputRef.current.value = '';
  }

  function clearError(key: string) {
    setErrors((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function clearErrorPrefix(prefix: string) {
    setErrors((previous) => {
      const entries = Object.entries(previous).filter(([key]) => !key.startsWith(prefix));
      if (entries.length === Object.keys(previous).length) return previous;
      return Object.fromEntries(entries);
    });
  }

  function patchSession(sessionId: string, updater: (session: PlanSession) => PlanSession) {
    setPlan((previous) =>
      previous
        ? {
            ...previous,
            sessions: previous.sessions.map((session) =>
              session.id === sessionId ? updater(session) : session,
            ),
          }
        : previous,
    );
  }

  function patchExercise(
    sessionId: string,
    exerciseId: string,
    updater: (exercise: PlanExercise) => PlanExercise,
  ) {
    patchSession(sessionId, (session) => ({
      ...session,
      exercises: session.exercises.map((exercise) =>
        exercise.id === exerciseId ? updater(exercise) : exercise,
      ),
    }));
  }

  function addSession() {
    if (!plan) return;
    const session = createSession(plan);
    setPlan((previous) =>
      previous ? { ...previous, sessions: [...previous.sessions, session] } : previous,
    );
    clearError('sessions');
    window.setTimeout(() => {
      const input = document.getElementById(`pdf-session-title-${session.id}`);
      if (input instanceof HTMLInputElement) {
        input.focus({ preventScroll: true });
        input.select();
        input.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, 50);
  }

  function removeSession(sessionId: string) {
    if (!plan || plan.sessions.length <= 1) return;
    setPlan((previous) =>
      previous
        ? { ...previous, sessions: previous.sessions.filter((session) => session.id !== sessionId) }
        : previous,
    );
    clearErrorPrefix(`session:${sessionId}:`);
    clearErrorPrefix(`exercise:${sessionId}:`);
  }

  function toggleRest(sessionId: string) {
    patchSession(sessionId, (session) => {
      const nextRest = !session.isRest;
      return {
        ...session,
        isRest: nextRest,
        exercises:
          !nextRest && session.exercises.length === 0
            ? [createBlankExercise()]
            : session.exercises,
      };
    });
    clearErrorPrefix(`session:${sessionId}:`);
    clearErrorPrefix(`exercise:${sessionId}:`);
  }

  function addExercise(sessionId: string) {
    const exercise = createBlankExercise();
    patchSession(sessionId, (session) => ({
      ...session,
      exercises: [...session.exercises, exercise],
    }));
    window.setTimeout(() => {
      const input = document.getElementById(`pdf-ex-name-${exercise.id}`);
      if (input instanceof HTMLInputElement) {
        input.focus({ preventScroll: true });
        input.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, 50);
  }

  function removeExercise(sessionId: string, exerciseId: string) {
    patchSession(sessionId, (session) => ({
      ...session,
      exercises: session.exercises.filter((exercise) => exercise.id !== exerciseId),
    }));
    clearErrorPrefix(`exercise:${sessionId}:${exerciseId}:`);
  }

  function handleSave() {
    if (!plan) return;
    const nextErrors = validatePlan(plan);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      window.setTimeout(() => {
        const root = document.querySelector('dialog[open] .pdf-import');
        const first = root?.querySelector<HTMLElement>('[aria-invalid="true"]');
        if (first) {
          first.focus({ preventScroll: true });
          first.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }, 40);
      return;
    }

    setErrors({});
    onSave(
      normalizeEditedPlan({
        ...plan,
        name: plan.name.trim() || fallbackPlanName(plan.sourceFileName),
      }),
    );
  }

  const isEdit = mode === 'edit';
  const isReview = stage === 'review' && plan !== null;
  const showEditor = plan !== null && (isEdit || stage === 'review');
  const showUpload = !isEdit && stage !== 'review';
  const totalExercises = plan
    ? plan.sessions.reduce(
        (total, session) => total + (session.isRest ? 0 : session.exercises.length),
        0,
      )
    : 0;
  const hasErrors = Object.keys(errors).length > 0;

  const footer = (
    <div className="pdf-actions">
      {isEdit ? (
        <span className="pdf-foot-note">
          <Lock size={13} aria-hidden="true" />
          Changes save in this browser
        </span>
      ) : isReview ? (
        <button type="button" className="btn btn-secondary btn-small" onClick={resetToUpload}>
          <RefreshCw size={15} aria-hidden="true" />
          Choose another PDF
        </button>
      ) : (
        <span className="pdf-foot-note">
          <Lock size={13} aria-hidden="true" />
          Read locally in your browser
        </span>
      )}
      <div className="pdf-actions-right">
        <button
          type="button"
          className={`btn ${isEdit || isReview ? 'btn-secondary' : 'btn-primary'}`}
          onClick={onClose}
        >
          {isEdit || isReview ? 'Cancel' : 'Close'}
        </button>
        {(isEdit || isReview) && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={!plan}
          >
            <Check size={17} aria-hidden="true" />
            {isEdit ? 'Save changes' : 'Save plan'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit workout plan' : 'Import a workout plan'}
      subtitle={
        isEdit
          ? 'Fix a day, exercise, set, rep or load. Your changes save to this plan.'
          : 'Upload a text-based PDF. Forma extracts the plan, then lets you fix sessions, exercises and numbers before saving.'
      }
      width="wide"
      footer={footer}
    >
      <div className="pdf-import">
        {showUpload && (
          <>
            <label
              className={`pdf-dropzone ${isDragging ? 'is-dragging' : ''} ${
                stage === 'parsing' ? 'is-busy' : ''
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              aria-busy={stage === 'parsing'}
            >
              <input
                ref={inputRef}
                id="plan-pdf-input"
                className="sr-only"
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleInputChange}
                disabled={stage === 'parsing'}
              />
              <span className="pdf-drop-icon" aria-hidden="true">
                {stage === 'parsing' ? (
                  <LoaderCircle size={26} className="spin" />
                ) : (
                  <Upload size={26} />
                )}
              </span>
              {stage === 'parsing' ? (
                <>
                  <strong>Reading your plan…</strong>
                  <p>Looking for sessions, exercises, sets and reps.</p>
                </>
              ) : (
                <>
                  <strong>Drop your plan PDF here</strong>
                  <p>or choose a file from your device</p>
                  <span className="pdf-choose">Choose PDF</span>
                </>
              )}
            </label>

            {error && (
              <div className="pdf-error" role="alert">
                <CircleAlert size={19} aria-hidden="true" />
                <div>
                  <strong>Could not import this file</strong>
                  <p>{error}</p>
                </div>
              </div>
            )}

            <div className="pdf-help">
              <div className="pdf-help-item">
                <FileText size={18} aria-hidden="true" />
                <p>
                  <strong>Best results:</strong> text-based PDFs with sets and reps, like
                  “Bench Press 4 x 8 @ 70 kg”, or a table with Exercise, Sets and Reps
                  columns.
                </p>
              </div>
              <div className="pdf-help-item">
                <Lock size={18} aria-hidden="true" />
                <p>
                  <strong>Private by design:</strong> the PDF is read in this browser. The
                  file is not uploaded to a server.
                </p>
              </div>
            </div>

            {existingPlanName && (
              <p className="pdf-replace-note">
                Saving a new plan will replace your current plan: {existingPlanName}.
              </p>
            )}
          </>
        )}

        {showEditor && plan && (
          <>
            <div className="pdf-summary">
              <span className="pdf-summary-icon" aria-hidden="true">
                <FileText size={22} />
              </span>
              <div className="pdf-summary-copy">
                <strong>{plan.sourceFileName}</strong>
                <span>
                  {plan.sessions.length} {plan.sessions.length === 1 ? 'session' : 'sessions'} ·{' '}
                  {totalExercises} {totalExercises === 1 ? 'exercise' : 'exercises'}
                  {plan.pageCount
                    ? ` · ${plan.pageCount} ${plan.pageCount === 1 ? 'page' : 'pages'}`
                    : ''}
                </span>
              </div>
              {hasErrors ? (
                <span className="soft-badge is-warning">
                  <CircleAlert size={13} aria-hidden="true" />
                  Check highlighted fields
                </span>
              ) : (
                <span className="soft-badge is-success">
                  <Check size={13} aria-hidden="true" />
                  Ready to save
                </span>
              )}
            </div>

            {!isEdit && existingPlanName && (
              <p className="pdf-replace-note">
                Saving replaces your current plan: {existingPlanName}.
              </p>
            )}

            <div className="field">
              <label htmlFor="plan-name">Plan name</label>
              <input
                id="plan-name"
                className="text-input"
                type="text"
                maxLength={90}
                value={plan.name}
                onChange={(event) =>
                  setPlan((previous) =>
                    previous ? { ...previous, name: event.target.value } : previous,
                  )
                }
              />
            </div>

            <div className="pdf-preview-head">
              <strong>Review and edit</strong>
              <span>
                {isEdit
                  ? 'Change any day, exercise or number, then save.'
                  : 'Fix anything the parser missed before you save.'}
              </span>
            </div>

            {hasErrors && (
              <div className="pdf-error" role="alert">
                <CircleAlert size={19} aria-hidden="true" />
                <div>
                  <strong>Check the highlighted fields</strong>
                  <p>Fix the fields marked in red, then save your plan.</p>
                </div>
              </div>
            )}

            <div className="pdf-sessions">
              {plan.sessions.map((session, sessionIndex) => {
                const titleKey = sessionFieldKey(session.id, 'title');
                const titleError = errors[titleKey];
                const sessionName =
                  session.title.trim() || session.dayLabel.trim() || `session ${sessionIndex + 1}`;

                return (
                  <article
                    className={`pdf-session pdf-session-edit ${session.isRest ? 'is-rest' : ''}`}
                    key={session.id}
                  >
                    <header className="pdf-edit-head">
                      <div className="pdf-edit-session-fields">
                        <div className="pdf-mini-field pdf-mini-day">
                          <label htmlFor={`pdf-session-day-${session.id}`}>Day label</label>
                          <input
                            id={`pdf-session-day-${session.id}`}
                            className="text-input"
                            type="text"
                            maxLength={24}
                            placeholder="e.g. Day 1"
                            value={session.dayLabel}
                            onChange={(event) => {
                              const value = event.target.value;
                              patchSession(session.id, (current) => ({
                                ...current,
                                dayLabel: value,
                              }));
                            }}
                          />
                        </div>

                        <div className="pdf-mini-field pdf-mini-title">
                          <label htmlFor={`pdf-session-title-${session.id}`}>Session name</label>
                          <input
                            id={`pdf-session-title-${session.id}`}
                            className="text-input"
                            type="text"
                            maxLength={60}
                            placeholder="e.g. Push"
                            value={session.title}
                            aria-invalid={titleError ? 'true' : undefined}
                            aria-describedby={titleError ? errorDomId(titleKey) : undefined}
                            onChange={(event) => {
                              const value = event.target.value;
                              patchSession(session.id, (current) => ({
                                ...current,
                                title: value,
                              }));
                              clearError(titleKey);
                            }}
                          />
                          {titleError && (
                            <span className="pdf-field-error" id={errorDomId(titleKey)}>
                              {titleError}
                            </span>
                          )}
                        </div>

                        <div className="pdf-mini-field pdf-mini-type">
                          <label htmlFor={`pdf-session-type-${session.id}`}>Type</label>
                          <select
                            id={`pdf-session-type-${session.id}`}
                            className="text-input"
                            value={session.type}
                            onChange={(event) => {
                              const value = event.target.value as WorkoutType;
                              patchSession(session.id, (current) => ({
                                ...current,
                                type: value,
                              }));
                            }}
                          >
                            {WORKOUT_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="pdf-edit-head-side">
                        <label className="pdf-rest-toggle" htmlFor={`pdf-session-rest-${session.id}`}>
                          <input
                            id={`pdf-session-rest-${session.id}`}
                            type="checkbox"
                            checked={Boolean(session.isRest)}
                            onChange={() => toggleRest(session.id)}
                          />
                          <span>Rest day</span>
                        </label>
                        <button
                          type="button"
                          className="icon-btn pdf-remove-session"
                          onClick={() => removeSession(session.id)}
                          disabled={plan.sessions.length === 1}
                          aria-label={`Remove ${sessionName}`}
                          title={
                            plan.sessions.length === 1
                              ? 'A plan needs at least one session'
                              : 'Remove session'
                          }
                        >
                          <Trash2 size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </header>

                    {session.isRest ? (
                      <div className="pdf-rest-editor">
                        <Moon size={17} aria-hidden="true" />
                        <div>
                          <strong>Rest day</strong>
                          <span>No exercises will be saved for this session.</span>
                        </div>
                      </div>
                    ) : (
                      <div className="pdf-ex-editor">
                        {session.exercises.length > 0 && (
                          <div className="pdf-ex-editor-head" aria-hidden="true">
                            <span>Exercise</span>
                            <span>Sets</span>
                            <span>Reps</span>
                            <span>Load</span>
                            <span />
                          </div>
                        )}

                        <ul className="pdf-ex-editor-list">
                          {session.exercises.map((exercise, exerciseIndex) => {
                            const nameKey = exerciseFieldKey(session.id, exercise.id, 'name');
                            const setsKey = exerciseFieldKey(session.id, exercise.id, 'sets');
                            const repsKey = exerciseFieldKey(session.id, exercise.id, 'reps');
                            const nameError = errors[nameKey];
                            const setsError = errors[setsKey];
                            const repsError = errors[repsKey];

                            return (
                              <li className="pdf-ex-editor-row" key={exercise.id}>
                                <div className="pdf-ex-field pdf-ex-field-name">
                                  <span className="pdf-mobile-label" aria-hidden="true">
                                    Exercise
                                  </span>
                                  <input
                                    id={`pdf-ex-name-${exercise.id}`}
                                    className="text-input"
                                    type="text"
                                    maxLength={64}
                                    placeholder="e.g. Bench press"
                                    value={exercise.name}
                                    aria-label={`Exercise ${exerciseIndex + 1} name in ${sessionName}`}
                                    aria-invalid={nameError ? 'true' : undefined}
                                    aria-describedby={
                                      nameError ? errorDomId(nameKey) : undefined
                                    }
                                    onChange={(event) => {
                                      const value = event.target.value;
                                      patchExercise(session.id, exercise.id, (current) => ({
                                        ...current,
                                        name: value,
                                      }));
                                      clearError(nameKey);
                                    }}
                                  />
                                  {exercise.note && (
                                    <small className="pdf-ex-note">
                                      Note from PDF: {exercise.note}
                                    </small>
                                  )}
                                  {nameError && (
                                    <span className="pdf-field-error" id={errorDomId(nameKey)}>
                                      {nameError}
                                    </span>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  className="icon-btn pdf-ex-delete"
                                  onClick={() => removeExercise(session.id, exercise.id)}
                                  aria-label={`Remove exercise ${exerciseIndex + 1} from ${sessionName}`}
                                  title="Remove exercise"
                                >
                                  <Trash2 size={16} aria-hidden="true" />
                                </button>

                                <div className="pdf-ex-field pdf-ex-sets">
                                  <span className="pdf-mobile-label" aria-hidden="true">
                                    Sets
                                  </span>
                                  <input
                                    id={`pdf-ex-sets-${exercise.id}`}
                                    className="text-input"
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    max={20}
                                    step={1}
                                    placeholder="4"
                                    value={exercise.sets ?? ''}
                                    aria-label={`Sets for exercise ${exerciseIndex + 1} in ${sessionName}`}
                                    aria-invalid={setsError ? 'true' : undefined}
                                    aria-describedby={
                                      setsError ? errorDomId(setsKey) : undefined
                                    }
                                    onChange={(event) => {
                                      const raw = event.target.value;
                                      const parsed = raw === '' ? null : Number(raw);
                                      patchExercise(session.id, exercise.id, (current) => ({
                                        ...current,
                                        sets:
                                          parsed === null || Number.isNaN(parsed)
                                            ? null
                                            : parsed,
                                      }));
                                      clearError(setsKey);
                                    }}
                                  />
                                  {setsError && (
                                    <span className="pdf-field-error" id={errorDomId(setsKey)}>
                                      {setsError}
                                    </span>
                                  )}
                                </div>

                                <div className="pdf-ex-field pdf-ex-reps">
                                  <span className="pdf-mobile-label" aria-hidden="true">
                                    Reps
                                  </span>
                                  <input
                                    id={`pdf-ex-reps-${exercise.id}`}
                                    className="text-input"
                                    type="text"
                                    maxLength={24}
                                    placeholder="8 or 45 sec"
                                    value={exercise.reps ?? ''}
                                    aria-label={`Reps for exercise ${exerciseIndex + 1} in ${sessionName}`}
                                    aria-invalid={repsError ? 'true' : undefined}
                                    aria-describedby={
                                      repsError ? errorDomId(repsKey) : undefined
                                    }
                                    onChange={(event) => {
                                      const raw = event.target.value;
                                      patchExercise(session.id, exercise.id, (current) => ({
                                        ...current,
                                        reps: raw === '' ? null : raw,
                                      }));
                                      clearError(repsKey);
                                    }}
                                  />
                                  {repsError && (
                                    <span className="pdf-field-error" id={errorDomId(repsKey)}>
                                      {repsError}
                                    </span>
                                  )}
                                </div>

                                <div className="pdf-ex-field pdf-ex-load">
                                  <span className="pdf-mobile-label" aria-hidden="true">
                                    Load
                                  </span>
                                  <input
                                    id={`pdf-ex-load-${exercise.id}`}
                                    className="text-input"
                                    type="text"
                                    maxLength={24}
                                    placeholder="70 kg"
                                    value={exercise.load ?? ''}
                                    aria-label={`Load for exercise ${exerciseIndex + 1} in ${sessionName}`}
                                    onChange={(event) => {
                                      const value = event.target.value;
                                      patchExercise(session.id, exercise.id, (current) => ({
                                        ...current,
                                        load: value,
                                      }));
                                    }}
                                  />
                                </div>
                              </li>
                            );
                          })}
                        </ul>

                        {session.exercises.length === 0 && (
                          <p className="pdf-ex-empty">
                            No exercises yet. Add one below, or mark this day as a rest day.
                          </p>
                        )}

                        <button
                          type="button"
                          className="text-btn pdf-add-ex"
                          onClick={() => addExercise(session.id)}
                        >
                          <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
                          Add exercise
                        </button>
                      </div>
                    )}

                    {session.notes.length > 0 && (
                      <ul className="pdf-notes-list">
                        {session.notes.map((note, index) => (
                          <li key={`${session.id}-note-${index}`}>{note}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>

            <button type="button" className="pdf-add-session" onClick={addSession}>
              <Plus size={17} strokeWidth={2.3} aria-hidden="true" />
              Add session
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}

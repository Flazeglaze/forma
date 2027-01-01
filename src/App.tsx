import { useEffect, useState } from 'react';
import { CalendarDays, Check, X } from 'lucide-react';
import type {
  ActiveSession,
  AppState,
  CustomExercise,
  MuscleGroup,
  Routine,
  TabId,
  ToastMessage,
  WeekdayKey,
  WeightUnit,
  WorkoutSummary,
} from './types';
import {
  createEmptyState,
  ensureDay,
  loadStoredState,
  saveState,
  type SaveStatus,
} from './data';
import {
  backupFileName,
  countLabel,
  createBackup,
  downloadBackup,
  mergeBackup,
  restoreBackup,
  type BackupData,
} from './lib/backup';
import { formatShortDate, todayIso, weekdayShort } from './lib/date';
import { useAppUpdate } from './lib/appUpdate';
import { applyWorkoutToDaily } from './lib/metrics';
import {
  WEEKDAYS,
  buildWorkoutSummary,
  createEmptySession,
  createSessionFromRoutine,
  finishSession,
  routineSetCount,
  uid,
  weekdayKeyFor,
} from './lib/training';
import { BottomNav } from './components/BottomNav';
import { DashboardView } from './components/DashboardView';
import { PlannerView } from './components/PlannerView';
import { SaveStatusChip } from './components/SaveStatusChip';
import { UpdateNotice } from './components/UpdateNotice';
import { WorkoutLogView } from './components/WorkoutLogView';
import { WorkoutSummaryModal } from './components/WorkoutSummaryModal';

function scrollToTop() {
  if (typeof window === 'undefined') return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
}

function BrandMark() {
  return (
    <span className="brand-lockup">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="21" height="21">
          <path
            d="M9 25V12a5 5 0 0 1 5-5h8"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="22.5" cy="21.5" r="3.3" fill="currentColor" />
        </svg>
      </span>
      <span className="brand-word">forma</span>
    </span>
  );
}

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    const currentToday = todayIso();
    const loaded = loadStoredState().state;
    if (!loaded) return createEmptyState(currentToday);
    return { ...loaded, daily: ensureDay(loaded.daily, currentToday) };
  });
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [tab, setTab] = useState<TabId>('dashboard');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [summary, setSummary] = useState<WorkoutSummary | null>(null);
  const { updateReady, applying: updateApplying, applyUpdate } = useAppUpdate();
  const today = todayIso();

  useEffect(() => {
    const outcome = saveState(state);
    setSaveStatus(outcome.ok ? 'saved' : (outcome.problem ?? 'unavailable'));
  }, [state]);

  useEffect(() => {
    if (saveStatus === 'saved') return;
    // Saves are failing: ask the browser to confirm before the tab closes.
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeLeave);
    return () => window.removeEventListener('beforeunload', warnBeforeLeave);
  }, [saveStatus]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function showToast(title: string, detail?: string) {
    setToast({ id: Date.now(), title, detail });
  }

  function changeTab(nextTab: TabId) {
    setTab(nextTab);
    scrollToTop();
  }

  function beginSession(session: ActiveSession, title: string, detail: string) {
    setState((previous) => ({ ...previous, activeSession: session }));
    setTab('log');
    scrollToTop();
    showToast(title, detail);
  }

  function handleStartRoutine(routine: Routine) {
    if (state.activeSession) {
      const confirmed = window.confirm(
        `A workout is already in progress. Discard it and start “${routine.name}”?`,
      );
      if (!confirmed) return;
    }
    beginSession(
      createSessionFromRoutine(routine, today),
      'Workout started',
      `${routine.name} · ${routineSetCount(routine)} target sets`,
    );
  }

  function handleStartEmpty() {
    if (state.activeSession) {
      const confirmed = window.confirm(
        'A workout is already in progress. Discard it and start an empty workout?',
      );
      if (!confirmed) return;
    }
    beginSession(
      createEmptySession(today),
      'Quick workout started',
      'Add exercises from the library as you go.',
    );
  }

  function handleStartToday() {
    if (state.activeSession) {
      changeTab('log');
      return;
    }
    const todayKey = weekdayKeyFor(today);
    const scheduled = state.routines.find(
      (routine) => routine.id === state.schedule[todayKey],
    );
    if (scheduled) {
      beginSession(
        createSessionFromRoutine(scheduled, today),
        'Workout started',
        `${scheduled.name} · ${routineSetCount(scheduled)} target sets`,
      );
      return;
    }
    changeTab('log');
  }

  function handleUpdateSession(session: ActiveSession) {
    setState((previous) => ({ ...previous, activeSession: session }));
  }

  function handleChangeUnit(unit: WeightUnit) {
    setState((previous) =>
      previous.weightUnit === unit ? previous : { ...previous, weightUnit: unit },
    );
  }

  function handleExportBackup(): boolean {
    const fileName = backupFileName(today);
    const ok = downloadBackup(createBackup(state), fileName);
    if (ok) showToast('Backup exported', `${fileName} was downloaded.`);
    return ok;
  }

  function handleImportBackup(data: BackupData, mode: 'merge' | 'replace') {
    if (mode === 'replace') {
      setState(restoreBackup(data, today));
      showToast(
        'Backup restored',
        `${countLabel(data.workouts.length, 'workout')} · ${countLabel(data.routines.length, 'routine')}`,
      );
      return;
    }

    const { state: merged, added } = mergeBackup(state, data, today);
    setState(merged);
    const parts: string[] = [];
    if (added.workouts > 0) parts.push(countLabel(added.workouts, 'workout'));
    if (added.routines > 0) parts.push(countLabel(added.routines, 'routine'));
    if (added.customExercises > 0) {
      parts.push(countLabel(added.customExercises, 'custom exercise'));
    }
    if (parts.length === 0) {
      showToast(
        'Nothing new to merge',
        'Every workout and routine in this backup is already on this device.',
      );
    } else {
      showToast('Backup merged', `${parts.join(' · ')} added`);
    }
  }

  function handleClearData() {
    setState(createEmptyState(today));
    setSummary(null);
    showToast(
      'All data cleared',
      'Workouts, routines, exercises and settings were removed from this device.',
    );
  }

  function handleDiscardSession() {
    if (!state.activeSession) return;
    const confirmed = window.confirm(
      'Discard this workout? Logged sets in this session will be lost.',
    );
    if (!confirmed) return;
    setState((previous) => ({ ...previous, activeSession: null }));
    showToast('Workout discarded', 'No sets were saved.');
  }

  function handleFinishSession() {
    const session = state.activeSession;
    if (!session) return;
    const result = finishSession(session);
    if (!result) {
      showToast('No completed sets', 'Mark at least one set as done before you finish.');
      return;
    }

    const { workout } = result;
    const workoutSummary = buildWorkoutSummary(workout, state.workouts);
    setState((previous) => {
      const daily = ensureDay(previous.daily, workout.date);
      return {
        ...previous,
        workouts: [...previous.workouts, workout],
        daily: daily.map((day) =>
          day.date === workout.date ? applyWorkoutToDaily(day, workout, 1) : day,
        ),
        activeSession: null,
      };
    });
    setSummary(workoutSummary);
    changeTab('dashboard');
  }

  function handleSaveRoutine(routine: Routine) {
    const exists = state.routines.some((item) => item.id === routine.id);
    setState((previous) => ({
      ...previous,
      routines: exists
        ? previous.routines.map((item) => (item.id === routine.id ? routine : item))
        : [...previous.routines, routine],
    }));
    showToast(
      exists ? 'Routine updated' : 'Routine saved',
      `${routine.name} · ${routine.exercises.length} ${
        routine.exercises.length === 1 ? 'exercise' : 'exercises'
      } · ${routineSetCount(routine)} sets`,
    );
  }

  function handleDeleteRoutine(routineId: string) {
    const routine = state.routines.find((item) => item.id === routineId);
    if (!routine) return;
    const assignedDays = WEEKDAYS.filter(
      (day) => state.schedule[day.key] === routineId,
    ).map((day) => day.short);
    const scheduleNote =
      assignedDays.length > 0
        ? ` It will be cleared from ${assignedDays.join(', ')} in your schedule.`
        : '';
    const confirmed = window.confirm(
      `Delete “${routine.name}”?${scheduleNote} Logged workouts stay in your history.`,
    );
    if (!confirmed) return;

    setState((previous) => {
      const schedule = { ...previous.schedule };
      for (const day of WEEKDAYS) {
        if (schedule[day.key] === routineId) schedule[day.key] = null;
      }
      return {
        ...previous,
        routines: previous.routines.filter((item) => item.id !== routineId),
        schedule,
      };
    });
    showToast('Routine deleted', `${routine.name} was removed.`);
  }

  function handleMoveRoutine(routineId: string, direction: -1 | 1) {
    setState((previous) => {
      const index = previous.routines.findIndex((item) => item.id === routineId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= previous.routines.length) return previous;
      const routines = [...previous.routines];
      [routines[index], routines[target]] = [routines[target], routines[index]];
      return { ...previous, routines };
    });
  }

  function handleAssignDay(day: WeekdayKey, routineId: string | null) {
    setState((previous) => ({
      ...previous,
      schedule: { ...previous.schedule, [day]: routineId },
    }));
  }

  function handleAddCustomExercise(name: string, muscleGroup: MuscleGroup) {
    const exercise: CustomExercise = {
      id: uid('custom'),
      name,
      muscleGroup,
      createdAt: new Date().toISOString(),
    };
    setState((previous) => ({
      ...previous,
      customExercises: [...previous.customExercises, exercise],
    }));
    showToast('Custom exercise added', `${name} · ${muscleGroup}`);
  }

  function handleRemoveCustomExercise(customId: string) {
    const exercise = state.customExercises.find((item) => item.id === customId);
    if (!exercise) return;
    const confirmed = window.confirm(
      `Remove “${exercise.name}” from your custom exercises? Routines that already use it keep it.`,
    );
    if (!confirmed) return;
    setState((previous) => ({
      ...previous,
      customExercises: previous.customExercises.filter((item) => item.id !== customId),
    }));
    showToast('Custom exercise removed', exercise.name);
  }

  return (
    <div className="app-shell">
      <div className="bg-orbs" aria-hidden="true">
        <span className="orb orb-indigo" />
        <span className="orb orb-cyan" />
      </div>

      <header className="app-top">
        <button
          type="button"
          className="brand-button"
          onClick={() => changeTab('dashboard')}
          aria-label="Forma dashboard"
        >
          <BrandMark />
        </button>
        <div className="top-meta">
          <span className="date-chip">
            <CalendarDays size={14} aria-hidden="true" />
            {weekdayShort(today)} {formatShortDate(today)}
          </span>
          <SaveStatusChip status={saveStatus} />
        </div>
      </header>

      <main className="app-main">
        <div className="tab-panel" key={tab}>
          {tab === 'dashboard' && (
            <DashboardView
              state={state}
              today={today}
              unit={state.weightUnit}
              saveStatus={saveStatus}
              onStartToday={handleStartToday}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onClearData={handleClearData}
            />
          )}
          {tab === 'log' && (
            <WorkoutLogView
              state={state}
              today={today}
              unit={state.weightUnit}
              onChangeUnit={handleChangeUnit}
              onStartRoutine={handleStartRoutine}
              onStartEmpty={handleStartEmpty}
              onUpdateSession={handleUpdateSession}
              onFinishSession={handleFinishSession}
              onDiscardSession={handleDiscardSession}
              onOpenPlanner={() => changeTab('planner')}
            />
          )}
          {tab === 'planner' && (
            <PlannerView
              state={state}
              today={today}
              onSaveRoutine={handleSaveRoutine}
              onDeleteRoutine={handleDeleteRoutine}
              onMoveRoutine={handleMoveRoutine}
              onAssignDay={handleAssignDay}
              onAddCustomExercise={handleAddCustomExercise}
              onRemoveCustomExercise={handleRemoveCustomExercise}
              onStartRoutine={handleStartRoutine}
            />
          )}
        </div>
      </main>

      <BottomNav
        activeTab={tab}
        hasActiveSession={Boolean(state.activeSession)}
        onChange={changeTab}
      />

      <WorkoutSummaryModal
        summary={summary}
        unit={state.weightUnit}
        onClose={() => setSummary(null)}
      />

      {(updateReady || toast) && (
        <div className="notice-stack">
          {updateReady && <UpdateNotice applying={updateApplying} onReload={applyUpdate} />}
          {toast && (
            <div className="toast" role="status" aria-live="polite" key={toast.id}>
              <span className="toast-icon" aria-hidden="true">
                <Check size={15} strokeWidth={2.8} />
              </span>
              <div className="toast-copy">
                <strong>{toast.title}</strong>
                {toast.detail && <p>{toast.detail}</p>}
              </div>
              <button
                type="button"
                className="toast-close"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

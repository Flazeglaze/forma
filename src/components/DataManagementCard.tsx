import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Download, Trash2, Upload } from 'lucide-react';
import type { AppState } from '../types';
import type { SaveStatus } from '../data';
import {
  computePersonalRecords,
  countLabel,
  parseBackup,
  type BackupData,
  type ParsedBackup,
} from '../lib/backup';
import { Sheet } from './Sheet';

type ImportMode = 'merge' | 'replace';

interface DataManagementCardProps {
  state: AppState;
  saveStatus: SaveStatus;
  onExportBackup: () => boolean;
  onImportBackup: (data: BackupData, mode: ImportMode) => void;
  onClearData: () => void;
}

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

const exportDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatExportDate(iso: string | null): string {
  if (!iso) return 'Export date not recorded';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Export date not recorded';
  return `Exported ${exportDateFormatter.format(date)}`;
}

/** Dashboard card for local save state, backup export/import and a safe reset. */
export function DataManagementCard({
  state,
  saveStatus,
  onExportBackup,
  onImportBackup,
  onClearData,
}: DataManagementCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importButtonRef = useRef<HTMLButtonElement>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [importPreview, setImportPreview] = useState<ParsedBackup | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [clearOpen, setClearOpen] = useState(false);
  const prCount = useMemo(() => computePersonalRecords(state.workouts).length, [state.workouts]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    // Keep keyboard focus on the Import button so the preview sheet returns it there.
    importButtonRef.current?.focus();
    setDataError(null);

    if (file.size > MAX_BACKUP_BYTES) {
      setDataError('That file is larger than 10\u00a0MB. Choose a Forma backup file under 10\u00a0MB.');
      return;
    }

    let text: string;
    try {
      text = await file.text();
    } catch {
      setDataError('Forma could not read that file. Try again, or choose another backup file.');
      return;
    }

    const result = parseBackup(text, file.name);
    if (!result.ok) {
      setDataError(result.error);
      return;
    }
    setImportMode('merge');
    setImportPreview(result.backup);
  }

  function handleExport() {
    setDataError(null);
    if (!onExportBackup()) {
      setDataError(
        'Forma could not create the backup file in this browser. Try again, or use another browser.',
      );
    }
  }

  function handleImportConfirm() {
    if (!importPreview) return;
    onImportBackup(importPreview.data, importMode);
    setImportPreview(null);
  }

  function handleClearConfirm() {
    onClearData();
    setClearOpen(false);
  }

  return (
    <>
      <section className="glass-card data-card" aria-labelledby="data-card-title">
        <header className="card-head">
          <div>
            <h2 id="data-card-title" className="card-title">
              Data &amp; backup
            </h2>
            <p className="card-sub">
              Export a backup before you clear browser data or move to a new phone.
            </p>
          </div>
        </header>

        <p className="data-meta">
          <span className="tabular">{countLabel(state.workouts.length, 'workout')}</span>
          {' · '}
          <span className="tabular">{countLabel(state.routines.length, 'routine')}</span>
          {' · '}
          <span className="tabular">{countLabel(prCount, 'PR')}</span>{' '}
          <span>{saveStatus === 'saved' ? 'saved on this device' : 'not saved yet'}</span>
        </p>

        {saveStatus !== 'saved' && (
          <p className="data-alert" role="alert">
            <AlertTriangle size={15} aria-hidden="true" />
            <span>
              <strong>Changes are not saving.</strong>{' '}
              {saveStatus === 'full'
                ? 'Device storage is full or blocked. Export a backup now, then free up space or leave private browsing.'
                : 'This browser blocks local storage. Your data stays in this tab only. Export a backup before you close it.'}
            </span>
          </p>
        )}

        <div className="data-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={16} aria-hidden="true" />
            Export Backup
          </button>
          <button
            ref={importButtonRef}
            type="button"
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} aria-hidden="true" />
            Import Backup
          </button>
          <button
            type="button"
            className="btn btn-secondary data-danger-btn"
            onClick={() => setClearOpen(true)}
          >
            <Trash2 size={16} aria-hidden="true" />
            Clear Data
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="Choose a backup file to import"
          onChange={handleFileChange}
        />

        {dataError && (
          <p className="data-error" role="alert">
            <AlertTriangle size={15} aria-hidden="true" />
            <span>{dataError}</span>
          </p>
        )}
      </section>

      {importPreview && (
        <Sheet
          open
          title="Import backup"
          subtitle="Check what is inside, then choose how to restore it."
          panelClassName="is-compact"
          onClose={() => setImportPreview(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setImportPreview(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`btn ${importMode === 'replace' ? 'btn-danger' : 'btn-primary'}`}
                onClick={handleImportConfirm}
              >
                {importMode === 'replace' ? 'Replace all data' : 'Merge backup'}
              </button>
            </>
          }
        >
          <div className="import-sheet">
            <div className="import-file">
              <span className="import-file-name">{importPreview.fileName}</span>
              <span className="import-file-date">{formatExportDate(importPreview.exportedAt)}</span>
            </div>

            <div className="summary-stats import-stats">
              <div className="summary-stat">
                <span>Workouts</span>
                <strong className="tabular">{importPreview.counts.workouts}</strong>
              </div>
              <div className="summary-stat">
                <span>Routines</span>
                <strong className="tabular">{importPreview.counts.routines}</strong>
              </div>
              <div className="summary-stat">
                <span>PRs</span>
                <strong className="tabular">{importPreview.counts.personalRecords}</strong>
              </div>
              <div className="summary-stat">
                <span>Custom exercises</span>
                <strong className="tabular">{importPreview.counts.customExercises}</strong>
              </div>
            </div>

            <fieldset className="import-options">
              <legend className="sr-only">How to restore this backup</legend>
              <label className={`import-option${importMode === 'merge' ? ' is-active' : ''}`}>
                <input
                  type="radio"
                  name="import-mode"
                  value="merge"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                />
                <span className="import-option-copy">
                  <strong>Merge with current data</strong>
                  <span>
                    Keep this device’s data and add workouts, routines and exercises that are new.
                  </span>
                </span>
              </label>
              <label
                className={`import-option${importMode === 'replace' ? ' is-active is-replace' : ''}`}
              >
                <input
                  type="radio"
                  name="import-mode"
                  value="replace"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                />
                <span className="import-option-copy">
                  <strong>Replace all data</strong>
                  <span>Delete this device’s data and restore the backup exactly.</span>
                </span>
              </label>
            </fieldset>

            {importMode === 'replace' && (
              <p className="import-warning" role="status">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>
                  {countLabel(state.workouts.length, 'workout')} and{' '}
                  {countLabel(state.routines.length, 'routine')} on this device will be removed.
                  Export a backup first if you may want them back.
                </span>
              </p>
            )}
          </div>
        </Sheet>
      )}

      {clearOpen && (
        <Sheet
          open
          title="Clear all data?"
          subtitle="This removes everything Forma stores on this device."
          panelClassName="is-compact"
          onClose={() => setClearOpen(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setClearOpen(false)}>
                Keep data
              </button>
              <button type="button" className="btn btn-danger" onClick={handleClearConfirm}>
                Clear all data
              </button>
            </>
          }
        >
          <div className="clear-sheet">
            <ul className="level2 clear-list">
              <li>
                <strong>Workout history and PRs</strong>
                <span>{countLabel(state.workouts.length, 'workout')} saved</span>
              </li>
              <li>
                <strong>Routines and schedule</strong>
                <span>{countLabel(state.routines.length, 'routine')} saved</span>
              </li>
              <li>
                <strong>Custom exercises and settings</strong>
                <span>
                  {countLabel(state.customExercises.length, 'custom exercise')}
                  {state.activeSession ? ' · session in progress' : ''}
                </span>
              </li>
            </ul>
            <p className="clear-tip">
              This cannot be undone. Export a backup first if you may want your data back.
            </p>
          </div>
        </Sheet>
      )}
    </>
  );
}

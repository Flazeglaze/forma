import { useMemo } from 'react';
import { Dumbbell, Plus, Trophy } from 'lucide-react';
import type { AppState, MuscleGroup } from '../types';
import { addDays, formatLongDate, formatShortDate } from '../lib/date';
import { formatDecimal, formatInt } from '../lib/format';
import { getStrengthRecords, getVolumeByMuscle } from '../lib/metrics';
import { PrAreaChart } from './charts';
import { TrendPill } from './TrendPill';

interface RecordsViewProps {
  state: AppState;
  today: string;
  onLogWorkout: () => void;
}

const VOLUME_COLORS: Record<MuscleGroup, string> = {
  Chest: '#3858f4',
  Back: '#0e8777',
  Legs: '#ff825e',
  Shoulders: '#f0b63f',
  Arms: '#8058d6',
  Core: '#14201c',
};

export function RecordsView({ state, today, onLogWorkout }: RecordsViewProps) {
  const data = useMemo(() => {
    const records = [...getStrengthRecords(state.workouts)].sort((a, b) => b.e1rm - a.e1rm);
    const volume = getVolumeByMuscle(state.workouts, addDays(today, -29), today);
    const totalVolume = volume.reduce((total, entry) => total + entry.volumeKg, 0);
    const maxVolume = Math.max(1, ...volume.map((entry) => entry.volumeKg));
    return { records, volume, totalVolume, maxVolume };
  }, [state.workouts, today]);

  if (data.records.length === 0) {
    return (
      <div className="view-enter">
        <section className="card empty-state empty-state-roomy">
          <span className="empty-icon">
            <Trophy size={26} aria-hidden="true" />
          </span>
          <h2>No personal records yet</h2>
          <p>
            Log a strength session with a main lift. Forma will estimate your one-rep max and
            track your best sets here.
          </p>
          <button type="button" className="btn btn-primary" onClick={onLogWorkout}>
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
            Log a strength workout
          </button>
        </section>
      </div>
    );
  }

  const [topRecord, ...otherRecords] = data.records;

  return (
    <div className="view-enter">
      <div className="dashboard-grid">
        <section className="card pr-spotlight span-7" aria-labelledby="records-top-name">
          <div className="pr-glow" aria-hidden="true" />
          <header className="spotlight-head">
            <div className="pr-top">
              <span className="pr-icon">
                <Trophy size={18} aria-hidden="true" />
              </span>
              <p className="card-kicker on-dark">Top personal best</p>
            </div>
            <span className="spotlight-chip">{topRecord.muscleGroup}</span>
          </header>

          <div className="spotlight-main">
            <div>
              <h2 id="records-top-name" className="spotlight-name">
                {topRecord.name}
              </h2>
              <div className="spotlight-value">
                {formatDecimal(topRecord.e1rm)}
                <span>kg</span>
              </div>
              <p className="spotlight-sub">
                Estimated 1RM from your best set:{' '}
                <strong>
                  {formatDecimal(topRecord.weightKg)} kg × {topRecord.reps}
                </strong>{' '}
                on {formatLongDate(topRecord.date)}
              </p>
            </div>
            <div className="spotlight-gain">
              <TrendPill delta={topRecord.gain} suffix=" kg" digits={1} />
              <span>since your first logged set</span>
            </div>
          </div>

          <div className="spotlight-chart">
            <PrAreaChart history={topRecord.history} />
          </div>

          <p className="spotlight-foot">
            Estimated 1RM = weight × (1 + reps ÷ 30). Use it to compare progress across sessions,
            not to plan a true max attempt.
          </p>
        </section>

        <section className="card volume-card span-5" aria-labelledby="records-volume-title">
          <header className="card-head">
            <div>
              <p className="card-kicker">Strength balance</p>
              <h2 id="records-volume-title" className="card-title">
                Volume by muscle group
              </h2>
              <p className="card-sub">Total weight moved in the last 30 days.</p>
            </div>
          </header>

          <div className="volume-total">
            <strong>{formatInt(data.totalVolume)}</strong>
            <span>kg lifted across all lifts</span>
          </div>

          <ul className="volume-list">
            {data.volume.map((entry) => (
              <li key={entry.group}>
                <div className="volume-head">
                  <span>{entry.group}</span>
                  <strong>{formatInt(entry.volumeKg)} kg</strong>
                </div>
                <div className="volume-track">
                  <span
                    style={{
                      width: `${entry.volumeKg > 0 ? Math.max(3, (entry.volumeKg / data.maxVolume) * 100) : 0}%`,
                      backgroundColor: VOLUME_COLORS[entry.group],
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {otherRecords.length > 0 && (
        <section className="records-section" aria-labelledby="records-all-title">
          <div className="section-heading-row">
            <div>
              <p className="card-kicker">All lifts</p>
              <h2 id="records-all-title" className="section-title">
                More personal records
              </h2>
            </div>
            <span className="soft-badge">Estimated 1RM</span>
          </div>

          <div className="pr-grid">
            {otherRecords.map((record) => (
              <article className="card pr-record-card" key={record.name}>
                <div className="pr-record-top">
                  <span className="pr-record-icon" aria-hidden="true">
                    <Dumbbell size={17} />
                  </span>
                  <span className="pr-muscle">{record.muscleGroup}</span>
                </div>
                <h3>{record.name}</h3>
                <div className="pr-record-value">
                  {formatDecimal(record.e1rm)}
                  <span>kg</span>
                </div>
                <p className="pr-record-set">
                  Best set: {formatDecimal(record.weightKg)} kg × {record.reps}
                </p>
                <div className="pr-record-foot">
                  <span>{formatShortDate(record.date)}</span>
                  <span className="pr-record-gain">
                    <TrendPill delta={record.gain} suffix=" kg" digits={1} />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

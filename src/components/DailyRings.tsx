import { clamp } from '../lib/metrics';
import { formatInt } from '../lib/format';

export interface RingItem {
  label: string;
  value: number;
  target: number;
  unit: string;
  color: string;
}

interface DailyRingsProps {
  items: RingItem[];
}

export function ringCompletion(items: RingItem[]): number {
  if (items.length === 0) return 0;
  return (
    items.reduce((total, item) => total + clamp(item.value / item.target, 0, 1), 0) /
    items.length
  );
}

export function DailyRings({ items }: DailyRingsProps) {
  const completion = ringCompletion(items);
  const percent = Math.round(completion * 100);
  const radii = [91, 71, 51];
  const circumference = (radius: number) => 2 * Math.PI * radius;

  return (
    <div
      className="rings"
      role="img"
      aria-label={`Daily goal progress: ${percent}% complete. ${items
        .map((item) => `${item.label} ${formatInt(item.value)} of ${formatInt(item.target)}`)
        .join('. ')}.`}
    >
      <svg viewBox="0 0 220 220" aria-hidden="true">
        {items.map((item, index) => {
          const radius = radii[index] ?? radii[radii.length - 1];
          const length = circumference(radius);
          const progress = clamp(item.value / item.target, 0, 1);
          return (
            <g key={item.label}>
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.17)"
                strokeWidth="11"
              />
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={`${length * progress} ${length}`}
                transform="rotate(-90 110 110)"
              />
            </g>
          );
        })}
      </svg>
      <div className="rings-center" aria-hidden="true">
        <span className="rings-value">{percent}%</span>
        <span className="rings-label">daily goal</span>
      </div>
    </div>
  );
}

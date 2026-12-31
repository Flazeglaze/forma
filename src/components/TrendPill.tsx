import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

interface TrendPillProps {
  delta: number | null;
  suffix?: string;
  lowerIsBetter?: boolean;
  digits?: number;
}

export function TrendPill({
  delta,
  suffix = '%',
  lowerIsBetter = false,
  digits = 0,
}: TrendPillProps) {
  if (delta === null) {
    return <span className="trend-pill is-neutral">No prior data</span>;
  }

  const isFlat = Math.abs(delta) < 0.05;
  const isGood = lowerIsBetter ? delta < 0 : delta > 0;
  const tone = isFlat ? 'neutral' : isGood ? 'good' : 'bad';
  const Icon = isFlat ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight;
  const sign = isFlat ? '' : delta > 0 ? '+' : '−';
  const value = isFlat ? '0' : Math.abs(delta).toFixed(digits);

  return (
    <span className={`trend-pill is-${tone}`}>
      <Icon size={14} strokeWidth={2.5} aria-hidden="true" />
      {sign}
      {value}
      {suffix}
    </span>
  );
}

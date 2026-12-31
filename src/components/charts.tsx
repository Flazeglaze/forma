import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatLongDate, formatShortDate } from '../lib/date';
import { formatAxisCount, formatDecimal, formatInt } from '../lib/format';
import type { PrHistoryPoint } from '../lib/metrics';

export interface ActivityPoint {
  date: string;
  label: string;
  activeMinutes: number;
  isToday: boolean;
}

interface ActivityBarsProps {
  data: ActivityPoint[];
  target: number;
  height?: number;
}

export function ActivityBars({ data, target, height = 236 }: ActivityBarsProps) {
  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 12, right: 4, left: 0, bottom: 0 }}
          accessibilityLayer
          aria-label="Active minutes per day"
        >
          <CartesianGrid vertical={false} stroke="#e7ebe4" strokeDasharray="3 5" />
          <XAxis
            dataKey="label"
            interval={data.length > 10 ? 1 : 0}
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#76837c', fontSize: 12 }}
            dy={8}
          />
          <YAxis
            hide
            domain={[0, (dataMax: number) => Math.max(dataMax, target) * 1.18]}
          />
          <ReferenceLine y={target} stroke="#98a59e" strokeDasharray="4 5" />
          <Tooltip
            cursor={{ fill: 'rgba(56, 88, 244, 0.06)' }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const point = payload[0].payload as ActivityPoint;
              return (
                <div className="chart-tooltip">
                  <span>{formatLongDate(point.date)}</span>
                  <strong>{point.activeMinutes} active min</strong>
                  <small>Daily pace: {target} min</small>
                </div>
              );
            }}
          />
          <Bar dataKey="activeMinutes" radius={[7, 7, 7, 7]} maxBarSize={data.length > 10 ? 20 : 36}>
            {data.map((point) => (
              <Cell
                key={point.date}
                fill={point.isToday ? '#3858f4' : point.activeMinutes >= target ? '#9badff' : '#d5ddff'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface StepPoint {
  date: string;
  label: string;
  steps: number;
}

interface StepsChartProps {
  data: StepPoint[];
  goal: number;
  height?: number;
}

export function StepsAreaChart({ data, goal, height = 300 }: StepsChartProps) {
  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 12, right: 8, left: -10, bottom: 0 }}
          accessibilityLayer
          aria-label="Daily steps over time"
        >
          <defs>
            <linearGradient id="stepsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3858f4" stopOpacity={0.26} />
              <stop offset="100%" stopColor="#3858f4" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#e7ebe4" strokeDasharray="3 5" />
          <XAxis
            dataKey="label"
            minTickGap={28}
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#76837c', fontSize: 12 }}
            dy={8}
          />
          <YAxis
            width={42}
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#76837c', fontSize: 11 }}
            tickFormatter={formatAxisCount}
            tickCount={4}
            domain={[0, (dataMax: number) => Math.ceil((Math.max(dataMax, goal) * 1.14) / 1000) * 1000]}
          />
          <ReferenceLine y={goal} stroke="#14201c" strokeDasharray="5 5" strokeOpacity={0.5} />
          <Tooltip
            cursor={{ stroke: '#9cabe0', strokeWidth: 1, strokeDasharray: '4 4' }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const point = payload[0].payload as StepPoint;
              return (
                <div className="chart-tooltip">
                  <span>{formatLongDate(point.date)}</span>
                  <strong>{formatInt(point.steps)} steps</strong>
                  <small>
                    {point.steps >= goal
                      ? `${formatInt(point.steps - goal)} above goal`
                      : `${formatInt(goal - point.steps)} short of goal`}
                  </small>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="steps"
            stroke="#3858f4"
            strokeWidth={2.5}
            fill="url(#stepsFill)"
            dot={false}
            activeDot={{ r: 5, fill: '#3858f4', stroke: '#ffffff', strokeWidth: 2 }}
            isAnimationActive
            animationDuration={550}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

interface SparklineProps {
  data: number[];
  color: string;
}

export function Sparkline({ data, color }: SparklineProps) {
  const points = data.map((value, index) => ({ index, value }));
  return (
    <div className="sparkline" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 5, right: 2, left: 2, bottom: 5 }}>
          <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2.3}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface PrAreaChartProps {
  history: PrHistoryPoint[];
}

export function PrAreaChart({ history }: PrAreaChartProps) {
  const data = history.map((point) => ({
    ...point,
    label: formatShortDate(point.date),
  }));

  return (
    <div className="pr-chart-canvas" role="img" aria-label="Estimated one-rep max history">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="prFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d8f25b" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#d8f25b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={26}
            tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }}
            dy={6}
          />
          <YAxis hide domain={['dataMin - 2', 'dataMax + 2']} />
          <Tooltip
            cursor={{ stroke: 'rgba(255,255,255,0.25)', strokeDasharray: '4 4' }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const point = payload[0].payload as PrHistoryPoint & { label: string };
              return (
                <div className="chart-tooltip light">
                  <span>{formatLongDate(point.date)}</span>
                  <strong>{formatDecimal(point.e1rm)} kg est. 1RM</strong>
                  <small>
                    Best set: {formatDecimal(point.weightKg)} kg × {point.reps}
                  </small>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="e1rm"
            stroke="#d8f25b"
            strokeWidth={2.5}
            fill="url(#prFill)"
            dot={false}
            activeDot={{ r: 4, fill: '#d8f25b', stroke: '#14201c', strokeWidth: 2 }}
            isAnimationActive
            animationDuration={550}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface WeightPoint {
  date: string;
  label: string;
  weightKg: number;
}

interface WeightChartProps {
  data: WeightPoint[];
  height?: number;
}

function weightTicksFor(data: WeightPoint[]): number[] {
  if (data.length === 0) return [0, 1];
  const weights = data.map((point) => point.weightKg);
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  const span = Math.max(max - min, 0.6);
  const step = span <= 2.4 ? 0.5 : span <= 4.5 ? 1 : 2;
  const lower = Math.floor((min - 0.25) / step) * step;
  const upper = Math.ceil((max + 0.25) / step) * step;
  const ticks: number[] = [];
  for (let value = lower; value <= upper + 1e-9; value += step) {
    ticks.push(Number(value.toFixed(1)));
  }
  return ticks.length >= 2 ? ticks : [lower, lower + step];
}

export function WeightAreaChart({ data, height = 300 }: WeightChartProps) {
  const weightTicks = weightTicksFor(data);

  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 12, right: 8, left: -10, bottom: 0 }}
          accessibilityLayer
          aria-label="Body weight over time"
        >
          <defs>
            <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0e8777" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#0e8777" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#e7ebe4" strokeDasharray="3 5" />
          <XAxis
            dataKey="label"
            minTickGap={28}
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#76837c', fontSize: 12 }}
            dy={8}
          />
          <YAxis
            width={44}
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#76837c', fontSize: 11 }}
            tickFormatter={(value: number) => value.toFixed(1)}
            domain={[weightTicks[0], weightTicks[weightTicks.length - 1]]}
            ticks={weightTicks}
            allowDecimals
          />
          <Tooltip
            cursor={{ stroke: '#85b8af', strokeWidth: 1, strokeDasharray: '4 4' }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const point = payload[0].payload as WeightPoint;
              return (
                <div className="chart-tooltip">
                  <span>{formatLongDate(point.date)}</span>
                  <strong>{formatDecimal(point.weightKg)} kg</strong>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="weightKg"
            stroke="#0e8777"
            strokeWidth={2.5}
            fill="url(#weightFill)"
            dot={false}
            activeDot={{ r: 5, fill: '#0e8777', stroke: '#ffffff', strokeWidth: 2 }}
            isAnimationActive
            animationDuration={550}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

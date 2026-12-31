const integerFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const oneDecimalFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatInt(value: number): string {
  return integerFormatter.format(Math.round(value));
}

export function formatDecimal(value: number, digits = 1): string {
  if (digits === 1) return oneDecimalFormatter.format(value);
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatKg(value: number): string {
  return `${formatDecimal(value, 1)} kg`;
}

export function formatMinutes(minutes: number): string {
  return `${formatInt(minutes)} min`;
}

export function formatSigned(value: number, digits = 1): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${formatDecimal(Math.abs(value), digits)}`;
}

export function formatAxisCount(value: number): string {
  if (value >= 1000) {
    const thousands = value / 1000;
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}k`;
  }
  return String(value);
}

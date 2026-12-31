import { EXERCISES } from '../catalog';
import type {
  PlanExercise,
  PlanSession,
  WorkoutPlan,
  WorkoutPreset,
  WorkoutType,
} from '../types';

export const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_PDF_PAGES = 30;
const WEIGHT_REGEX =
  /(\d+(?:\.\d+)?)(?:\s*[-–—]\s*(\d+(?:\.\d+)?))?\s*(kg|kgs|lbs?)\b/i;

export class PlanImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PlanImportError';
  }
}

type PdfJsModule = typeof import('pdfjs-dist');
let pdfjsLoader: Promise<PdfJsModule> | null = null;

async function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfjsLoader) {
    pdfjsLoader = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
  }
  return pdfjsLoader;
}

interface TextPiece {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function groupTextItems(items: unknown[]): string[] {
  const pieces: TextPiece[] = [];

  for (const item of items) {
    if (!item || typeof item !== 'object' || !('str' in item)) continue;
    const textItem = item as {
      str?: unknown;
      transform?: unknown;
      width?: unknown;
      height?: unknown;
    };
    if (typeof textItem.str !== 'string' || textItem.str.trim() === '') continue;
    const transform = Array.isArray(textItem.transform) ? textItem.transform : [];
    const x = Number(transform[4] ?? 0);
    const y = Number(transform[5] ?? 0);
    const height =
      typeof textItem.height === 'number' && textItem.height > 0 ? textItem.height : 10;
    const width = typeof textItem.width === 'number' ? textItem.width : 0;
    pieces.push({ str: textItem.str, x, y, width, height });
  }

  if (pieces.length === 0) return [];

  const tolerance = 2.5;
  pieces.sort((a, b) => {
    const vertical = b.y - a.y;
    if (Math.abs(vertical) > tolerance) return vertical;
    return a.x - b.x;
  });

  const rows: TextPiece[][] = [];
  for (const piece of pieces) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - piece.y) <= tolerance) {
      row.push(piece);
    } else {
      rows.push([piece]);
    }
  }

  return rows
    .map((row) => {
      row.sort((a, b) => a.x - b.x);
      let line = '';
      let previousEnd: number | null = null;
      for (const piece of row) {
        if (previousEnd !== null) {
          const gap = piece.x - previousEnd;
          const needsSpace =
            gap > Math.max(1.4, piece.height * 0.14) &&
            !line.endsWith(' ') &&
            !piece.str.startsWith(' ');
          if (needsSpace) line += ' ';
        }
        line += piece.str;
        previousEnd = piece.x + piece.width;
      }
      return line.replace(/\s+/g, ' ').trim();
    })
    .filter(Boolean);
}

async function extractPdfLines(file: File): Promise<{
  lines: string[];
  pageCount: number;
  metaTitle?: string;
}> {
  const pdfjs = await loadPdfJs();
  let cleanup: (() => Promise<void>) | null = null;

  try {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
    cleanup = () => loadingTask.destroy();
    const document = await loadingTask.promise;

    if (document.numPages > MAX_PDF_PAGES) {
      throw new PlanImportError(
        `This PDF has more than ${MAX_PDF_PAGES} pages. Split it into a smaller plan and try again.`,
      );
    }

    const lines: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      lines.push(...groupTextItems(content.items));
    }

    let metaTitle: string | undefined;
    try {
      const metadata = await document.getMetadata();
      const info = metadata.info as { Title?: unknown } | undefined;
      if (typeof info?.Title === 'string' && info.Title.trim()) {
        metaTitle = info.Title.trim();
      }
    } catch {
      // Metadata is optional.
    }

    if (lines.join('').replace(/\s/g, '').length === 0) {
      throw new PlanImportError(
        'This PDF has no readable text. Scanned image PDFs are not supported. Export the plan again as a text-based PDF.',
      );
    }

    return { lines, pageCount: document.numPages, metaTitle };
  } catch (error) {
    if (error instanceof PlanImportError) throw error;
    const name =
      error && typeof error === 'object' && 'name' in error
        ? String((error as { name?: unknown }).name)
        : '';
    if (name === 'PasswordException') {
      throw new PlanImportError(
        'This PDF is password-protected. Remove the password, then choose the file again.',
      );
    }
    throw new PlanImportError(
      'This PDF could not be read. Check that the file is not damaged, then export it again as a text-based PDF.',
    );
  } finally {
    if (cleanup) await cleanup().catch(() => undefined);
  }
}

/* ---------- Text helpers ---------- */

const PAGE_NOISE = /^(?:page\s*)?\d{1,2}(?:\s*(?:of|\/)\s*\d{1,2})?$/i;
const WEEK_HEADING = /^(week|phase|block|mesocycle)\s+\d+\b/i;
const LIST_MARKER = /^(?:[\s•●▪◦*]+|[-–—]\s+|\d{1,2}[.)]\s+)/;

function cleanLine(raw: string): string {
  return raw
    .replace(/\u00a0/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\t/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripListMarker(line: string): string {
  return line.replace(LIST_MARKER, '').trim();
}

function prettifyTitle(text: string): string {
  const trimmed = text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^[\s:–—\-|.]+/, '')
    .replace(/[\s:–—\-|.]+$/, '');
  if (!trimmed) return '';
  if (trimmed !== trimmed.toUpperCase()) return trimmed;
  return trimmed
    .toLowerCase()
    .replace(/\b([a-z])/g, (letter) => letter.toUpperCase())
    .replace(/\b(And|Or|Of|The|To|For|A|An)\b/g, (word) => word.toLowerCase());
}

function normalizeExerciseName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const EXERCISE_ALIASES: Record<string, string> = {
  'bench press': 'Bench press',
  'barbell bench press': 'Bench press',
  'flat bench press': 'Bench press',
  'db bench press': 'Bench press',
  'dumbbell bench press': 'Bench press',
  'incline dumbbell press': 'Incline dumbbell press',
  'incline db press': 'Incline dumbbell press',
  'incline dumbbell bench press': 'Incline dumbbell press',
  'incline press': 'Incline dumbbell press',
  'back squat': 'Back squat',
  'barbell squat': 'Back squat',
  squat: 'Back squat',
  squats: 'Back squat',
  'romanian deadlift': 'Romanian deadlift',
  'romanian deadlifts': 'Romanian deadlift',
  rdl: 'Romanian deadlift',
  rdls: 'Romanian deadlift',
  deadlift: 'Deadlift',
  deadlifts: 'Deadlift',
  'barbell deadlift': 'Deadlift',
  'conventional deadlift': 'Deadlift',
  'barbell row': 'Barbell row',
  'barbell rows': 'Barbell row',
  'bent over row': 'Barbell row',
  'bent over rows': 'Barbell row',
  'overhead press': 'Overhead press',
  'overhead presses': 'Overhead press',
  ohp: 'Overhead press',
  'standing press': 'Overhead press',
  'shoulder press': 'Overhead press',
  'barbell shoulder press': 'Overhead press',
  'military press': 'Overhead press',
  'dumbbell curl': 'Dumbbell curl',
  'dumbbell curls': 'Dumbbell curl',
  'db curl': 'Dumbbell curl',
  'db curls': 'Dumbbell curl',
  'bicep curl': 'Dumbbell curl',
  'bicep curls': 'Dumbbell curl',
  'biceps curl': 'Dumbbell curl',
  'tricep pushdown': 'Tricep pushdown',
  'tricep pushdowns': 'Tricep pushdown',
  'triceps pushdown': 'Tricep pushdown',
  'triceps pushdowns': 'Tricep pushdown',
  'rope pushdown': 'Tricep pushdown',
  'cable pushdown': 'Tricep pushdown',
  'cable crunch': 'Cable crunch',
  'cable crunches': 'Cable crunch',
  'rope crunch': 'Cable crunch',
};

const SORTED_ALIASES = Object.entries(EXERCISE_ALIASES).sort(
  (a, b) => b[0].length - a[0].length,
);

function findCatalogExercise(name: string): string | undefined {
  const normalized = normalizeExerciseName(name);
  if (!normalized) return undefined;
  for (const definition of EXERCISES) {
    if (normalizeExerciseName(definition.name) === normalized) return definition.name;
  }
  for (const [alias, target] of SORTED_ALIASES) {
    if (
      normalized === alias ||
      normalized.startsWith(`${alias} `) ||
      normalized.endsWith(` ${alias}`) ||
      normalized.includes(` ${alias} `)
    ) {
      return target;
    }
  }
  return undefined;
}

function inferWorkoutType(title: string): WorkoutType {
  const text = title.toLowerCase();
  if (/\b(run|running|jog|jogging|5k|10k|marathon|sprint|sprints|tempo)\b/.test(text)) {
    return 'Run';
  }
  if (/\b(cycle|cycling|bike|biking|ride|riding|spin|spinning)\b/.test(text)) return 'Cycle';
  if (/\b(swim|swimming|pool)\b/.test(text)) return 'Swim';
  if (/\b(walk|walking|hike|hiking)\b/.test(text)) return 'Walk';
  if (/\b(rest|mobility|stretch|stretching|yoga|pilates|recovery)\b/.test(text)) {
    return 'Mobility';
  }
  if (/\b(hiit|interval|intervals|circuit|conditioning|metcon|wod)\b/.test(text)) {
    return 'HIIT';
  }
  return 'Strength';
}

function isRestTitle(title: string): boolean {
  return /^(rest|rest day|off day|recovery day|recovery|active recovery)$/i.test(title.trim());
}

/* ---------- Session headers ---------- */

interface HeaderInfo {
  dayLabel: string;
  title: string;
  kind: 'day' | 'weekday' | 'keyword';
}

const SESSION_WORDS = new Set([
  'push',
  'pull',
  'legs',
  'leg',
  'upper body',
  'lower body',
  'full body',
  'fullbody',
  'upper',
  'lower',
  'chest',
  'back',
  'shoulders',
  'shoulder',
  'arms',
  'arm',
  'biceps',
  'triceps',
  'core',
  'abs',
  'glutes',
  'quads',
  'hamstrings',
  'cardio',
  'hiit',
  'intervals',
  'conditioning',
  'mobility',
  'stretching',
  'rest',
  'recovery',
  'active recovery',
  'yoga',
  'pilates',
  'run',
  'cycle',
  'bike',
  'swim',
  'walk',
  'hike',
  'rowing',
  'elliptical',
]);

const DAY_PREFIXES: Record<string, string> = {
  day: 'Day',
  session: 'Session',
  workout: 'Workout',
};

function matchKeywordHeader(line: string): HeaderInfo | null {
  if (line.length > 42) return null;
  const lower = line
    .toLowerCase()
    .replace(/[()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!lower) return null;
  const base = lower.replace(/\s+(day|session|workout)$/, '').trim();
  const tokens = base
    .split(/\s*(?:&|\+|,|\/|\band\b)\s*/i)
    .map((token) => token.trim())
    .filter(Boolean);
  if (tokens.length === 0 || tokens.length > 4) return null;
  if (!tokens.every((token) => SESSION_WORDS.has(token))) return null;
  return { dayLabel: '', title: prettifyTitle(line), kind: 'keyword' };
}

function detectSessionHeader(line: string): HeaderInfo | null {
  const clean = line.trim().replace(/\s+/g, ' ');
  if (!clean || clean.length > 100) return null;

  const dayMatch = clean.match(
    /^(day|session|workout)\s*([0-9]{1,2}|[a-d])\b(?:\s*(?:of|\/)\s*\d+)?\s*(?:[:\-–—|.]\s*)?(.*)$/i,
  );
  if (dayMatch) {
    const prefixKey = dayMatch[1].toLowerCase();
    const prefix = DAY_PREFIXES[prefixKey] ?? 'Day';
    const number = dayMatch[2].toUpperCase();
    const dayLabel = `${prefix} ${number}`;
    const rawTitle = dayMatch[3].trim();
    return {
      dayLabel,
      title: rawTitle ? prettifyTitle(rawTitle) : 'Training day',
      kind: 'day',
    };
  }

  const weekdayMatch = clean.match(
    /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b\s*(?:[:\-–—|.]\s*)?(.*)$/i,
  );
  if (weekdayMatch) {
    const dayLabel = prettifyTitle(weekdayMatch[1]);
    const rawTitle = weekdayMatch[2].trim();
    return {
      dayLabel,
      title: rawTitle ? prettifyTitle(rawTitle) : 'Training day',
      kind: 'weekday',
    };
  }

  return matchKeywordHeader(clean);
}

/* ---------- Exercise parsing ---------- */

const REPS_PART = String.raw`(?<reps>\d+(?:\s*[-–—]\s*\d+)?|AMRAP|to failure|max(?:imum)?)`;
const REPS_UNIT = String.raw`(?<repsUnit>reps?|seconds?|secs?|s)?`;

const EXERCISE_X_PATTERN = new RegExp(
  String.raw`^(?<name>.+?)\s*[:\-–—|]?\s*[(\[]?\s*(?<sets>\d{1,2})\s*(?:sets?\s*)?(?:x|×|of)\s*${REPS_PART}\s*${REPS_UNIT}\s*[)\]]?(?<rest>.*)$`,
  'i',
);

const FRAGMENT_PATTERN = new RegExp(
  String.raw`^[(\[]?\s*(?<sets>\d{1,2})\s*(?:sets?\s*)?(?:x|×|of)\s*${REPS_PART}\s*${REPS_UNIT}\s*[)\]]?(?<rest>.*)$`,
  'i',
);

const TABLE_PATTERN = new RegExp(
  String.raw`^(?<name>.+?)\s+(?<sets>\d{1,2})\s+${REPS_PART}\s*${REPS_UNIT}(?<rest>.*)$`,
  'i',
);

interface ParsedPrescription {
  name: string;
  sets: number;
  reps: string;
  rest: string;
}

interface ParsedExercise {
  name: string;
  sets: number;
  reps: string;
  load?: string;
  weightKg?: number;
  note?: string;
  raw: string;
}

interface PrescriptionGroups {
  name?: string;
  sets?: string;
  reps?: string;
  repsUnit?: string;
  rest?: string;
  [key: string]: string | undefined;
}

function cleanExerciseName(name: string): string {
  return name
    .replace(/^[\s\-–—:|•●]+/, '')
    .replace(/[\s\-–—:|]+$/, '')
    .replace(/[(\[]\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeReps(reps: string, unit?: string): string {
  const raw = reps.trim();
  if (/^(amrap|to failure|max(?:imum)?)$/i.test(raw)) {
    if (/^amrap$/i.test(raw)) return 'AMRAP';
    if (/^max/i.test(raw)) return 'Max';
    return 'To failure';
  }
  const normalized = raw.replace(/\s*[-–—]\s*/g, '–');
  const unitLower = (unit ?? '').toLowerCase();
  if (/^(s|sec|secs|second|seconds)$/.test(unitLower)) return `${normalized} sec`;
  return normalized;
}

function finalizePrescription(
  groups: PrescriptionGroups,
  rawLine: string,
  options: { fallbackName?: string; table?: boolean },
): ParsedPrescription | null {
  const sets = Number(groups.sets);
  if (!Number.isInteger(sets) || sets < 1 || sets > 20) return null;

  const rawReps = groups.reps?.trim() ?? '';
  if (!rawReps) return null;
  const leadingNumber = rawReps.match(/^\d+/);
  if (leadingNumber && Number(leadingNumber[0]) < 1) return null;

  const name = cleanExerciseName(groups.name || options.fallbackName || '');
  if (!name || name.length < 2 || name.length > 64) return null;
  if (/^(week|phase|block|page)\b/i.test(name)) return null;
  if (options.table) {
    const rest = groups.rest ?? '';
    if (rest && /^[A-Za-z]/.test(rest)) return null;
  }

  // Keep the raw line only for debugging and accessible titles.
  void rawLine;
  return {
    name,
    sets,
    reps: normalizeReps(rawReps, groups.repsUnit),
    rest: groups.rest ?? '',
  };
}

function parseExerciseContent(
  content: string,
  fallbackName?: string | null,
): ParsedPrescription | null {
  const crossMatch = content.match(EXERCISE_X_PATTERN);
  if (crossMatch?.groups) {
    return finalizePrescription(crossMatch.groups as PrescriptionGroups, content, {});
  }

  if (fallbackName) {
    const fragmentMatch = content.match(FRAGMENT_PATTERN);
    if (fragmentMatch?.groups) {
      return finalizePrescription(fragmentMatch.groups as PrescriptionGroups, content, {
        fallbackName,
      });
    }
  }

  const tableMatch = content.match(TABLE_PATTERN);
  if (tableMatch?.groups) {
    return finalizePrescription(tableMatch.groups as PrescriptionGroups, content, {
      table: true,
    });
  }

  return null;
}

function parseLoad(text: string): { load?: string; weightKg?: number } {
  const match = text.match(WEIGHT_REGEX);
  if (match) {
    const first = Number(match[1]);
    const second = match[2] ? Number(match[2]) : undefined;
    const isPounds = match[3].toLowerCase().startsWith('lb');
    const unit = isPounds ? 'lb' : 'kg';
    const load = second !== undefined ? `${match[1]}–${match[2]} ${unit}` : `${match[1]} ${unit}`;
    const weightKg = isPounds
      ? Math.round(first * 0.45359237 * 10) / 10
      : first;
    return { load, weightKg };
  }
  const percent = text.match(/(\d{1,3})\s*%\s*(?:1\s*rm|1rm)?/i);
  if (percent) return { load: `${percent[1]}% 1RM` };
  if (/\b(bodyweight|body weight|bw)\b/i.test(text)) return { load: 'Bodyweight' };
  return {};
}

function buildExercise(parsed: ParsedPrescription, raw: string): ParsedExercise | null {
  const name = cleanExerciseName(parsed.name);
  if (!name || name.length < 2 || name.length > 64) return null;
  if (/^(week|phase|block|page)\b/i.test(name)) return null;

  const rest = (parsed.rest ?? '').trim().replace(/[)\]]+$/, '').trim();
  let loadInfo = parseLoad(rest);
  let cleanName = name;

  if (!loadInfo.load) {
    const nameLoad = parseLoad(cleanName);
    if (nameLoad.load) {
      loadInfo = nameLoad;
      cleanName = cleanName.replace(WEIGHT_REGEX, '').replace(/[(\[]\s*[)\]]/g, ' ').trim();
    }
  }

  if (!loadInfo.load) {
    const bare = rest.replace(/[()@]/g, ' ').trim();
    if (/^\d+(?:\.\d+)?$/.test(bare)) {
      const weight = Number(bare);
      loadInfo = { load: `${bare} kg`, weightKg: weight };
    }
  }

  const note = rest
    .replace(WEIGHT_REGEX, ' ')
    .replace(/\b(?:bodyweight|body\s+weight|bw)\b/gi, ' ')
    .replace(/\b\d{1,3}\s*%\s*(?:1\s*rm|1rm)?/gi, ' ')
    .replace(/[()@,;:\-–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    name: cleanName || name,
    sets: parsed.sets,
    reps: parsed.reps,
    ...(loadInfo.load ? { load: loadInfo.load, weightKg: loadInfo.weightKg } : {}),
    ...(note && note.length <= 60 ? { note } : {}),
    raw,
  };
}

function isLikelyExerciseName(line: string): boolean {
  if (line.length < 3 || line.length > 60) return false;
  if (/[.!?]$/.test(line)) return false;
  const words = line.split(/\s+/);
  if (words.length > 7) return false;
  if (
    /^(rest|notes?|tempo|warm|cool|minute|seconds?|rounds?|superset|repeat|finisher|aim|focus|do|hold|keep|perform|complete|after|between|start|finish|instructions?|coach|page|week|phase|block)\b/i.test(
      line,
    )
  ) {
    return false;
  }
  if (/[;:]/.test(line)) return false;
  return /[A-Za-z]{2,}/.test(line);
}

function isNoteLine(line: string): boolean {
  if (line.length > 180) return false;
  return (
    /^(rest|notes?|tempo|warm[\s-]?up|cool[\s-]?down|finisher|superset|rounds?|repeat|hold|focus|aim|keep|perform|complete|after|between|start|finish|rpe|amrap|instructions?|coach)/i.test(
      line,
    ) || /\b\d+\s*(?:seconds?|secs?|minutes?|mins?)\b/i.test(line)
  );
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

/* ---------- Plan parsing ---------- */

export interface ParsePlanOptions {
  fileName: string;
  metaTitle?: string;
  pageCount?: number;
}

function titleFromFileName(fileName: string): string {
  const base = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return 'Imported plan';
  return base.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()).slice(0, 90);
}

function isUsablePlanName(value: string): boolean {
  const clean = value.trim();
  if (clean.length < 3 || clean.length > 90) return false;
  if (
    /^(untitled|workout plan|training plan|fitness plan|exercise plan|document\d*|microsoft word)\b/i.test(
      clean,
    )
  ) {
    return false;
  }
  return !/\.(docx?|pdf|txt|rtf)$/i.test(clean);
}

function choosePlanName(
  metaTitle: string | undefined,
  leadingTitle: string | null,
  fileName: string,
): string {
  if (metaTitle && isUsablePlanName(metaTitle)) return prettifyTitle(metaTitle).slice(0, 90);
  if (leadingTitle && isUsablePlanName(leadingTitle)) {
    return prettifyTitle(leadingTitle).slice(0, 90);
  }
  return titleFromFileName(fileName);
}

export function parseWorkoutPlan(text: string, options: ParsePlanOptions): WorkoutPlan {
  const lines = text
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((line) => line && !PAGE_NOISE.test(line));

  const sessions: PlanSession[] = [];
  let current: PlanSession | null = null;
  let leadingTitle: string | null = null;
  let pendingName: string | null = null;
  let sessionCounter = 0;
  let exerciseCounter = 0;

  function addSession(dayLabel: string, title: string): PlanSession {
    sessionCounter += 1;
    const session: PlanSession = {
      id: `session-${sessionCounter}`,
      dayLabel,
      title,
      type: inferWorkoutType(title),
      exercises: [],
      notes: [],
      ...(isRestTitle(title) ? { isRest: true } : {}),
    };
    sessions.push(session);
    return session;
  }

  function addExercise(session: PlanSession, parsed: ParsedExercise) {
    exerciseCounter += 1;
    const exercise: PlanExercise = {
      id: `exercise-${exerciseCounter}`,
      name: parsed.name,
      sets: parsed.sets,
      reps: parsed.reps,
      ...(parsed.load ? { load: parsed.load } : {}),
      ...(parsed.weightKg !== undefined ? { weightKg: parsed.weightKg } : {}),
      ...(parsed.note ? { note: parsed.note } : {}),
      raw: parsed.raw,
      ...(findCatalogExercise(parsed.name)
        ? { catalogName: findCatalogExercise(parsed.name) }
        : {}),
    };
    session.exercises.push(exercise);
  }

  for (const rawLine of lines) {
    let content = stripListMarker(rawLine);
    if (!content || PAGE_NOISE.test(content)) continue;

    const header = detectSessionHeader(content);
    if (header) {
      pendingName = null;

      if (
        header.kind === 'keyword' &&
        current &&
        current.exercises.length === 0 &&
        current.notes.length === 0 &&
        /^Day\s+\d+$/i.test(current.dayLabel) &&
        (current.title === 'Training day' || current.title === current.dayLabel)
      ) {
        current.title = header.title;
        current.type = inferWorkoutType(header.title);
        if (isRestTitle(header.title)) current.isRest = true;
        continue;
      }

      if (current) {
        const repeatedDayHeader =
          header.dayLabel !== '' &&
          header.dayLabel === current.dayLabel &&
          header.title === current.title;
        const repeatedKeywordHeader =
          header.kind === 'keyword' &&
          current.dayLabel === '' &&
          header.title === current.title;
        if (repeatedDayHeader || repeatedKeywordHeader) continue;
      }

      current = addSession(header.dayLabel, header.title);
      continue;
    }

    if (WEEK_HEADING.test(content)) {
      pendingName = null;
      continue;
    }

    if (!current) {
      const parsed = parseExerciseContent(content);
      if (parsed) {
        const built = buildExercise(parsed, content);
        if (built) {
          const session = addSession('', 'Full session');
          current = session;
          addExercise(session, built);
          continue;
        }
      }
      const titleCandidate =
        content.length >= 2 &&
        content.length <= 90 &&
        !isNoteLine(content) &&
        !parseExerciseContent(content);
      if (titleCandidate && (!leadingTitle || !isUsablePlanName(leadingTitle))) {
        leadingTitle = content;
      }
      continue;
    }

    const parsed = parseExerciseContent(content, pendingName);
    if (parsed) {
      const built = buildExercise(parsed, content);
      if (built) {
        addExercise(current, built);
        pendingName = null;
        continue;
      }
    }

    if (pendingName && !parseExerciseContent(content, pendingName)) {
      // A pending name followed by an unrelated line is not an exercise.
      pendingName = null;
    }

    content = content.replace(/\s+/g, ' ').trim();
    if (isNoteLine(content)) {
      if (current.notes.length < 6) current.notes.push(content);
      pendingName = null;
      continue;
    }

    if (isLikelyExerciseName(content)) {
      pendingName = content;
      continue;
    }

    pendingName = null;
  }

  const keptSessions = sessions.filter(
    (session) => session.exercises.length > 0 || Boolean(session.isRest),
  );
  const exerciseCount = keptSessions.reduce(
    (total, session) => total + session.exercises.length,
    0,
  );

  if (exerciseCount === 0) {
    throw new PlanImportError(
      'No exercises were found in this PDF. Use lines such as “Bench Press 4 x 8 @ 70 kg”, or a table with Exercise, Sets and Reps columns.',
    );
  }

  for (const session of keptSessions) {
    if (!session.title.trim()) session.title = session.dayLabel || 'Training day';
  }

  return {
    id: makeId('plan'),
    name: choosePlanName(options.metaTitle, leadingTitle, options.fileName),
    sourceFileName: options.fileName,
    importedAt: new Date().toISOString(),
    ...(options.pageCount ? { pageCount: options.pageCount } : {}),
    sessions: keptSessions,
  };
}

export async function readWorkoutPlanFromPdf(file: File): Promise<WorkoutPlan> {
  if (file.size === 0) {
    throw new PlanImportError('This file is empty. Choose a PDF with your workout plan.');
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new PlanImportError('This PDF is larger than 10 MB. Choose a smaller file.');
  }
  const looksLikePdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
  if (!looksLikePdf) {
    throw new PlanImportError('Choose a PDF file.');
  }

  const { lines, pageCount, metaTitle } = await extractPdfLines(file);
  return parseWorkoutPlan(lines.join('\n'), {
    fileName: file.name,
    metaTitle,
    pageCount,
  });
}

export function countPlanExercises(plan: WorkoutPlan): number {
  return plan.sessions.reduce((total, session) => total + session.exercises.length, 0);
}

function syncEditedExercise(exercise: PlanExercise): PlanExercise {
  const name = exercise.name.trim();
  const load = exercise.load?.trim() ?? '';
  const loadInfo = load ? parseLoad(load) : {};
  const catalogName = findCatalogExercise(name);
  const reps = exercise.reps?.trim() ?? '';
  return {
    id: exercise.id,
    name,
    sets: exercise.sets,
    reps: reps || null,
    ...(load ? { load: loadInfo.load ?? load } : {}),
    ...(loadInfo.weightKg !== undefined ? { weightKg: loadInfo.weightKg } : {}),
    ...(exercise.note ? { note: exercise.note } : {}),
    raw: exercise.raw || name,
    ...(catalogName ? { catalogName } : {}),
  };
}

export function normalizeEditedPlan(plan: WorkoutPlan): WorkoutPlan {
  return {
    ...plan,
    sessions: plan.sessions.map((session) => {
      const isRest = Boolean(session.isRest);
      return {
        id: session.id,
        dayLabel: session.dayLabel.trim(),
        title: session.title.trim(),
        type: session.type,
        exercises: isRest ? [] : session.exercises.map(syncEditedExercise),
        notes: session.notes,
        ...(isRest ? { isRest: true } : {}),
      };
    }),
  };
}

function repsForLog(reps: string | null): number | undefined {
  if (!reps || /sec/i.test(reps)) return undefined;
  const match = reps.match(/^\d+/);
  if (!match) return undefined;
  const value = Number(match[0]);
  return Number.isInteger(value) && value >= 1 && value <= 100 ? value : undefined;
}

export function presetFromPlanSession(session: PlanSession): WorkoutPreset {
  const exercises: NonNullable<WorkoutPreset['exercises']> = [];
  const seen = new Set<string>();

  if (session.type === 'Strength') {
    for (const exercise of session.exercises) {
      if (!exercise.catalogName || seen.has(exercise.catalogName)) continue;
      seen.add(exercise.catalogName);
      const reps = repsForLog(exercise.reps);
      exercises.push({
        name: exercise.catalogName,
        ...(exercise.weightKg !== undefined && exercise.weightKg > 0
          ? { weightKg: exercise.weightKg }
          : {}),
        ...(reps !== undefined ? { reps } : {}),
      });
      if (exercises.length >= 6) break;
    }
  }

  return {
    type: session.type,
    title: session.title || session.dayLabel || 'Planned session',
    ...(session.notes.length > 0 ? { notes: session.notes.slice(0, 2).join(' ') } : {}),
    ...(exercises.length > 0 ? { exercises } : {}),
  };
}


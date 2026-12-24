// RESPONSIBILITY: Zero-dependency 5-field UTC cron expression matcher and next-run ISO timestamp calculator.
// FLOW: CoreBackgroundSchedulerService | SuperadminBackupOperationsService -> core-cron-matcher.helper.ts

const CRON_FIELD_BOUNDS: ReadonlyArray<readonly [min: number, max: number]> = [
  [0, 59], // minute
  [0, 23], // hour
  [1, 31], // day of month
  [1, 12], // month
  [0, 6],  // day of week (0=Sunday)
];

function parseField(raw: string, min: number, max: number): Set<number> | null {
  const result = new Set<number>();
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) return null;
    const [rangePart, stepPart] = trimmed.split('/');
    const step = stepPart === undefined ? 1 : Number.parseInt(stepPart, 10);
    if (!Number.isInteger(step) || step <= 0) return null;

    let start = min;
    let end = max;
    if (rangePart !== '*') {
      if (rangePart?.includes('-')) {
        const [a, b] = rangePart.split('-');
        start = Number.parseInt(a ?? '', 10);
        end = Number.parseInt(b ?? '', 10);
      } else {
        start = Number.parseInt(rangePart ?? '', 10);
        end = stepPart === undefined ? start : max;
      }
    }
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < min || end > max || start > end) {
      return null;
    }
    for (let v = start; v <= end; v += step) result.add(v);
  }
  return result.size > 0 ? result : null;
}

function parseCron(expression: string): Set<number>[] | null {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== 5) return null;
  const sets: Set<number>[] = [];
  for (let i = 0; i < 5; i += 1) {
    const [min, max] = CRON_FIELD_BOUNDS[i]!;
    const parsed = parseField(fields[i]!, min, max);
    if (!parsed) return null;
    sets.push(parsed);
  }
  return sets;
}

export function matchesCronMinute(expression: string, date: Date): boolean {
  const sets = parseCron(expression);
  if (!sets) return false;
  return (
    sets[0]!.has(date.getUTCMinutes()) &&
    sets[1]!.has(date.getUTCHours()) &&
    sets[2]!.has(date.getUTCDate()) &&
    sets[3]!.has(date.getUTCMonth() + 1) &&
    sets[4]!.has(date.getUTCDay())
  );
}

/** Computes the next matching UTC ISO timestamp within the next 366 days, or null if invalid. */
export function computeNextCronRunIso(expression: string, fromDate: Date = new Date()): string | null {
  const sets = parseCron(expression);
  if (!sets) return null;
  const cursor = new Date(fromDate.getTime());
  cursor.setUTCSeconds(0, 0);
  cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);
  const limit = 366 * 24 * 60;
  for (let i = 0; i < limit; i += 1) {
    if (
      sets[3]!.has(cursor.getUTCMonth() + 1) &&
      sets[2]!.has(cursor.getUTCDate()) &&
      sets[4]!.has(cursor.getUTCDay()) &&
      sets[1]!.has(cursor.getUTCHours()) &&
      sets[0]!.has(cursor.getUTCMinutes())
    ) {
      return cursor.toISOString();
    }
    if (!sets[3]!.has(cursor.getUTCMonth() + 1)) {
      cursor.setUTCMonth(cursor.getUTCMonth() + 1, 1);
      cursor.setUTCHours(0, 0, 0, 0);
    } else if (!sets[2]!.has(cursor.getUTCDate()) || !sets[4]!.has(cursor.getUTCDay())) {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      cursor.setUTCHours(0, 0, 0, 0);
    } else if (!sets[1]!.has(cursor.getUTCHours())) {
      cursor.setUTCHours(cursor.getUTCHours() + 1, 0, 0, 0);
    } else {
      cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);
    }
  }
  return null;
}

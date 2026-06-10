export const MISSION_STATUSES = ['pending', 'accepted', 'declined'] as const;
export type MissionStatus = (typeof MISSION_STATUSES)[number];

/** ISO weekday: 1 = Monday … 7 = Sunday */
export type WeeklySchedule = {
  weekdays: number[];
  startHour: number;
  endHour: number;
};

export const WEEKDAY_OPTIONS = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 7, label: 'Sun' },
] as const;

export function defaultWeeklySchedule(shift?: string | null): WeeklySchedule {
  if (shift === 'night') {
    return { weekdays: [1, 2, 3, 4, 5], startHour: 20, endHour: 24 };
  }
  if (shift === 'day') {
    return { weekdays: [1, 2, 3, 4, 5], startHour: 8, endHour: 17 };
  }
  return { weekdays: [1, 2, 3, 4, 5], startHour: 9, endHour: 17 };
}

export function parseWeeklySchedule(value: unknown): WeeklySchedule | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const weekdays = Array.isArray(raw.weekdays)
    ? raw.weekdays.filter((d): d is number => typeof d === 'number' && d >= 1 && d <= 7)
    : [];
  const startHour = typeof raw.startHour === 'number' ? raw.startHour : NaN;
  const endHour = typeof raw.endHour === 'number' ? raw.endHour : NaN;
  if (
    weekdays.length === 0 ||
    startHour < 0 ||
    startHour > 23 ||
    endHour < 1 ||
    endHour > 24 ||
    endHour <= startHour
  ) {
    return null;
  }
  return { weekdays, startHour, endHour };
}

export function dateToIsoWeekday(date: Date): number {
  const js = date.getUTCDay();
  return js === 0 ? 7 : js;
}

export function addUtcDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function getLocalDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function localDateFromIso(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return getLocalDateKey(parsed);
}

export function addDaysLocal(dateKey: string, deltaDays: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day + deltaDays);
  return getLocalDateKey(date);
}

export function getLast7LocalDateKeys(todayKey: string): string[] {
  return [-6, -5, -4, -3, -2, -1, 0].map((offset) => addDaysLocal(todayKey, offset));
}

export function formatDisplayDate(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return 'Hôm nay';
  if (dateKey === addDaysLocal(todayKey, 1)) return 'Ngày mai';
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

export function formatDurationClock(remainingMs: number): string {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

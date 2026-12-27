export const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Format a local Date object into "YYYY-MM-DD" without UTC conversion.
 */
export function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parse a "YYYY-MM-DD" string into a local Date at midnight (no UTC shift).
 */
export function parseDateKey(dateKey) {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function getTodayKey() {
  return toDateKey(new Date());
}

export function addDays(date, delta) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
  return next;
}

export function addMonths(date, delta) {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

/**
 * Build a 35- or 42-cell Sunday-Saturday grid for the given year & 0-based month.
 */
export function getMonthGridDates(year, monthIndex) {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const lastOfMonth = new Date(year, monthIndex + 1, 0);

  const startOffset = firstOfMonth.getDay(); // 0 = Sun
  const totalDaysInMonth = lastOfMonth.getDate();
  const totalCells = startOffset + totalDaysInMonth <= 35 ? 35 : 42;

  const startDate = new Date(year, monthIndex, 1 - startOffset);
  const cells = [];

  for (let i = 0; i < totalCells; i += 1) {
    const cellDate = addDays(startDate, i);
    cells.push({
      date: cellDate,
      dateKey: toDateKey(cellDate),
      dayNumber: cellDate.getDate(),
      isCurrentMonth: cellDate.getMonth() === monthIndex && cellDate.getFullYear() === year,
    });
  }

  return cells;
}

/**
 * Return the 7 Sunday-Saturday dates for the week containing anchorDate.
 */
export function getWeekDates(anchorDate) {
  const startOfWeek = addDays(anchorDate, -anchorDate.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(startOfWeek, i);
    return {
      date,
      dateKey: toDateKey(date),
      dayNumber: date.getDate(),
      weekdayShort: WEEKDAY_NAMES[date.getDay()],
    };
  });
}

export function formatMonthYear(date) {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatWeekRange(weekDates) {
  if (!weekDates.length) return '';
  const first = weekDates[0].date;
  const last = weekDates[weekDates.length - 1].date;
  const sameMonth = first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear();

  if (sameMonth) {
    const monthName = first.toLocaleDateString('en-US', { month: 'short' });
    return `${monthName} ${first.getDate()} – ${last.getDate()}, ${last.getFullYear()}`;
  }

  const startStr = first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endStr = last.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${startStr} – ${endStr}`;
}

export function formatReadableDateKey(dateKey) {
  const date = parseDateKey(dateKey);
  if (!date) return 'No due date';
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function kolkataToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addCalendarDays(dateStr: string, days: number) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

export function weekdayIndex(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function nextWeekday(target: number, minDaysAhead: number, now = new Date()) {
  const today = kolkataToday(now);
  for (let offset = minDaysAhead; offset < minDaysAhead + 21; offset += 1) {
    const date = addCalendarDays(today, offset);
    if (weekdayIndex(date) === target) return date;
  }
  throw new Error("Could not find a matching date.");
}

export function upcomingAnnual(month: number, day: number, now = new Date()) {
  const today = kolkataToday(now);
  const year = Number(today.slice(0, 4));
  const candidate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  if (candidate >= today) return candidate;
  return `${year + 1}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function eventStart(date: string, time: string) {
  return new Date(`${date}T${time}:00+05:30`);
}

export function hoursUntil(start: Date, now: Date) {
  return (start.getTime() - now.getTime()) / 36e5;
}

export function isOlderThanHours(isoDate: string, hours: number) {
  return Date.now() - new Date(isoDate).getTime() > hours * 3600 * 1000;
}

export function daysUntil(start: Date, now: Date) {
  return (start.getTime() - now.getTime()) / 864e5;
}

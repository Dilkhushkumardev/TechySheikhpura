import { FEST_INFO, type FestEvent } from '../data/techySheikhpuraData';

interface ParsedWindow {
  startUtc: string;
  endUtc: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}` +
    `${pad2(date.getUTCMonth() + 1)}` +
    `${pad2(date.getUTCDate())}T` +
    `${pad2(date.getUTCHours())}` +
    `${pad2(date.getUTCMinutes())}` +
    `${pad2(date.getUTCSeconds())}Z`
  );
}

function parseTime12h(raw: string): { hour: number; minute: number } | null {
  const m = raw.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let hour = Number.parseInt(m[1], 10);
  const minute = Number.parseInt(m[2], 10);
  const meridiem = m[3].toUpperCase();
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  return { hour, minute };
}

function resolveEventWindow(dateStr: string, timeStr: string): ParsedWindow {
  let day = 28;
  if (/day\s*2|sep\s*29/i.test(dateStr)) {
    day = 29;
  } else {
    const dayMatch = dateStr.match(/sep\s*(\d{1,2})/i);
    if (dayMatch) {
      day = Number.parseInt(dayMatch[1], 10) || 28;
    }
  }

  const timeMatches = Array.from(timeStr.matchAll(/(\d{1,2}:\d{2}\s*(?:AM|PM))/gi)).map((m) =>
    parseTime12h(m[1])
  );
  const startClock = timeMatches[0] ?? { hour: 10, minute: 0 };

  // Convert IST (UTC+05:30) cleanly into UTC ms
  const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
  const startUtcMs = Date.UTC(2026, 8, day, startClock.hour, startClock.minute, 0) - istOffsetMs;

  let endUtcMs: number;
  if (/24\s*hours/i.test(timeStr)) {
    endUtcMs = startUtcMs + 24 * 60 * 60 * 1000;
  } else if (timeMatches[1]) {
    endUtcMs =
      Date.UTC(2026, 8, day, timeMatches[1].hour, timeMatches[1].minute, 0) - istOffsetMs;
    if (endUtcMs <= startUtcMs) {
      endUtcMs += 12 * 60 * 60 * 1000;
    }
  } else {
    endUtcMs = startUtcMs + 2 * 60 * 60 * 1000;
  }

  return {
    startUtc: formatUtcStamp(new Date(startUtcMs)),
    endUtc: formatUtcStamp(new Date(endUtcMs)),
  };
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildGoogleCalendarUrl(event: FestEvent): string {
  const { startUtc, endUtc } = resolveEventWindow(event.date, event.time);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${event.title} — ${FEST_INFO.shortName}`,
    dates: `${startUtc}/${endUtc}`,
    location: `${event.venue}, ${FEST_INFO.shortCollegeName}, NH-333A, Mehus, Bihar`,
    details: `${event.tagline}\n\nTeam: ${event.teamSize} | Entry: ${event.entryFee} | Prizes: ${event.prizes}\n\n${event.description}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadEventIcs(event: FestEvent): void {
  const { startUtc, endUtc } = resolveEventWindow(event.date, event.time);
  const nowUtc = formatUtcStamp(new Date());
  const description = [
    event.tagline,
    `Category: ${event.category} | Entry: ${event.entryFee} | Team: ${event.teamSize}`,
    `Prizes: ${event.prizes}`,
    event.description,
  ].join('\n\n');

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TechySheikhpura 2026//GEC Sheikhpura//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@techysheikhpura26.gecsheikhpura`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${escapeIcsText(`${event.title} — ${FEST_INFO.shortName}`)}`,
    `LOCATION:${escapeIcsText(`${event.venue}, ${FEST_INFO.shortCollegeName}`)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `TechySheikhpura26-${event.id}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

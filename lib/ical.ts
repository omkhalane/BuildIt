export type CalendarContest = {
  id: string;
  name: string;
  platform: string;
  category: string;
  startTimeSeconds: number;
  durationSeconds: number | null;
  url?: string;
};

// Eventio uses stable, URL-safe slugs rather than provider-specific numeric IDs.
export function isContestId(id: string) {
  return id.length > 0 && id.length <= 512 && /^[a-z0-9]/i.test(id) && !/[^a-z0-9_-]/i.test(id);
}

function escapeText(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

function stamp(s: number) {
  return new Date(s * 1000).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function fold(line: string) {
  const lines: string[] = [];
  let part = "", bytes = 0;
  for (const c of line) {
    const n = Buffer.byteLength(c);
    if (bytes + n > 75) { lines.push(part); part = " "; bytes = 1; }
    part += c;
    bytes += n;
  }
  lines.push(part);
  return lines.join("\r\n");
}

// Shared validation for external links in both React and calendar files.
export function safeContestUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 4096 || /[\u0000-\u0020\u007f]/.test(value)) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* invalid URL */ }
}

export function contestCalendar(contests: CalendarContest[], now = Date.now(), demo = false) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BuildIt//Contest calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const c of contests) {
    if (!isContestId(c.id) || !Number.isFinite(c.startTimeSeconds)) continue;
    lines.push("BEGIN:VEVENT",
      "UID:" + (demo ? "demo-" : "eventio-") + c.id + "@buildit.local",
      "DTSTAMP:" + stamp(Math.floor(now / 1000)),
      "DTSTART:" + stamp(c.startTimeSeconds));
    // Unknown end times must not be represented as invented durations.
    if (c.durationSeconds !== null && c.durationSeconds > 0) lines.push("DTEND:" + stamp(c.startTimeSeconds + c.durationSeconds));
    lines.push("SUMMARY:" + escapeText(c.name),
      "DESCRIPTION:" + escapeText(demo ? "Fictional local demo contest" : c.platform + " · " + c.category + ". Schedule from Eventio; confirm with the organizer."));
    const url = !demo && safeContestUrl(c.url);
    if (url) lines.push("URL:" + url);
    lines.push("END:VEVENT");
  }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}

import { z } from "zod";
import { demoEnabled } from "./demo-mode";
import { boundedText } from "./bounded-body";
import { fetchWithoutRedirect } from "./provider-http";
import { isContestId, safeContestUrl, type CalendarContest } from "./ical";

export const EVENTIO_CALENDAR = "https://www.event-io.me/calendar";
const EVENTIO_EVENTS = "https://www.event-io.me/api/v1/events";
const PAGE_SIZE = 100;
const MAX_PAGES = 5;
export const MAX_UPCOMING_EVENTS = PAGE_SIZE * MAX_PAGES;
const CACHE_TTL = 5 * 60 * 1000;

const responseSchema = z.object({
  data: z.array(z.unknown()).max(PAGE_SIZE),
  pagination: z.object({ hasNext: z.boolean() }),
});
const eventSchema = z.object({
  slug: z.string(),
  title: z.string().trim().min(1),
  platform: z.string().trim().min(1).max(80),
  category: z.string().nullish(),
  event_type: z.string().nullish(),
  start_time: z.string().nullish(),
  startDate: z.string().nullish(),
  end_time: z.string().nullish(),
  endDate: z.string().nullish(),
  url: z.unknown().optional(),
  canonicalUrl: z.unknown().optional(),
  tags: z.array(z.unknown()).nullish(),
});

const categoryLabels: Record<string, string> = {
  competitive_programming: "Coding contest",
  global_competition: "Competition",
  hackathon: "Hackathon",
  hiring_challenge: "Hiring challenge",
  data_science: "Data science",
  community_event: "Community event",
  conference: "Conference",
  cybersecurity_ctf: "Cybersecurity CTF",
  open_source: "Open source",
  live_stream: "Live stream",
};

function categoryLabel(category: string | null | undefined, eventType: string | null | undefined, platform: string, tags: unknown[]) {
  // Match Eventio's own calendar normalization: production has legacy labels
  // such as "Tech Event", so filtering on canonical DB categories loses events.
  for (const value of [category, eventType]) {
    const key = value?.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    if (key && Object.hasOwn(categoryLabels, key)) return categoryLabels[key];
  }
  if (["codeforces", "leetcode", "atcoder", "codechef", "hackerrank", "geeksforgeeks"].includes(platform)) return "Coding contest";
  if (["mlh", "devpost", "unstop"].includes(platform) || tags.includes("hackathon")) return "Hackathon";
  return "Developer event";
}

function normalizeEvent(value: unknown, now: number): CalendarContest | undefined {
  const result = eventSchema.safeParse(value);
  if (!result.success) return;
  const event = result.data;
  if (!isContestId(event.slug)) return;
  const start = Date.parse(event.start_time ?? event.startDate ?? "");
  if (!Number.isFinite(start) || start <= now) return;
  const startTimeSeconds = Math.floor(start / 1000);
  const end = Date.parse(event.end_time ?? event.endDate ?? "");
  const durationSeconds = Number.isFinite(end) && end > start ? Math.ceil(end / 1000) - startTimeSeconds : null;
  const platform = event.platform.toLowerCase();
  return {
    id: event.slug,
    name: event.title.slice(0, 300),
    platform,
    category: categoryLabel(event.category, event.event_type, platform, event.tags ?? []),
    startTimeSeconds,
    durationSeconds,
    url: safeContestUrl(event.canonicalUrl) ?? safeContestUrl(event.url) ??
      "https://www.event-io.me/events/" + encodeURIComponent(event.slug),
  };
}

/** Read the same public event API as Eventio's own calendar, without user tokens. */
export async function fetchEventioContests(now = Date.now()): Promise<CalendarContest[]> {
  const events = new Map<string, CalendarContest>();
  const signal = AbortSignal.timeout(15000);
  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = new URL(EVENTIO_EVENTS);
    url.search = new URLSearchParams({
      status: "upcoming",
      sort: "start_date",
      order: "asc",
      page: String(page),
      limit: String(PAGE_SIZE),
    }).toString();
    const response = await fetchWithoutRedirect(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal,
    });
    if (!response.ok) throw new Error("Eventio contest feed unavailable (" + response.status + ")");
    const result = responseSchema.parse(JSON.parse(await boundedText(response, 4 * 1024 * 1024)));
    for (const row of result.data) {
      const event = normalizeEvent(row, now);
      if (event) events.set(event.id, event);
    }
    if (!result.pagination.hasNext) break;
  }
  return [...events.values()].sort((a, b) => a.startTimeSeconds - b.startTimeSeconds || a.id.localeCompare(b.id));
}

let cached: { items: CalendarContest[]; expiresAt: number } | undefined;

export async function upcomingContests(now = Date.now()): Promise<CalendarContest[]> {
  if (demoEnabled()) {
    return ["Demo practice round", "Demo educational round", "Demo weekend contest"].map((name, i) => ({
      id: "practice-" + i,
      name,
      platform: "codeforces",
      category: "Coding contest",
      startTimeSeconds: Math.floor(now / 1000) + (i + 1) * 86400,
      durationSeconds: 7200,
    }));
  }
  // Share fresh public results within an isolate; never cache private data.
  let items: CalendarContest[];
  if (cached && Date.now() < cached.expiresAt) items = cached.items;
  else {
    // Store only completed responses: never share request-scoped Worker I/O.
    items = await fetchEventioContests(now);
    cached = { items, expiresAt: Date.now() + CACHE_TTL };
  }
  return items.filter(c => c.startTimeSeconds * 1000 > now);
}

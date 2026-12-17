import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchEventioContests, upcomingContests } from "./contests";

const now = Date.parse("2026-12-17T00:00:00Z");
const event = (slug: string, overrides: Record<string, unknown> = {}) => ({
  slug, title: slug, platform: "codeforces", category: "Competitive Programming",
  startDate: "2027-01-01T12:00:00Z", endDate: "2027-01-01T14:00:00Z",
  url: "https://codeforces.com/contests/123", ...overrides,
});
const page = (data: unknown[], hasNext = false) => Response.json({ data, pagination: { hasNext } });

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("Eventio upcoming events", () => {
  it("paginates the actual public API, normalizes legacy categories and deduplicates", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(page([event("cf"), event("mlh", {
        platform: "MLH", category: "Tech Event", start_time: "2026-12-31T10:00:00Z",
        end_time: "2027-01-02T10:00:00Z", url: "https://mlh.io/",
      })], true))
      .mockResolvedValueOnce(page([event("cf"), event("lc", { platform: "leetcode", endDate: null, url: null })]));
    vi.stubGlobal("fetch", request);
    const items = await fetchEventioContests(now);
    expect(items.map(c => c.id)).toEqual(["mlh", "cf", "lc"]);
    expect(items[0]).toMatchObject({ platform: "mlh", category: "Hackathon", durationSeconds: 172800 });
    expect(items[1]).toMatchObject({ category: "Coding contest", durationSeconds: 7200 });
    expect(items[2]).toMatchObject({ durationSeconds: null, url: "https://www.event-io.me/events/lc" });
    expect(request).toHaveBeenCalledTimes(2);
    for (const [index, [input, init]] of request.mock.calls.entries()) {
      const url = new URL(input);
      expect(url.origin + url.pathname).toBe("https://www.event-io.me/api/v1/events");
      expect(Object.fromEntries(url.searchParams)).toEqual({
        status: "upcoming", sort: "start_date", order: "asc", limit: "100", page: String(index + 1),
      });
      expect(init.redirect).toBe("manual");
      expect(init.headers).toEqual({ Accept: "application/json" });
    }
  });

  it("drops past, invalid, and unsafe-ID rows without inventing dates or following unsafe links", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(page([
      event("past", { startDate: "2026-01-01T12:00:00Z" }),
      event("invalid", { startDate: "not-a-date" }),
      event("bad/id"), null,
      event("future", { endDate: "2026-12-30T12:00:00Z", url: "javascript:alert(1)", canonicalUrl: "http://example.com" }),
    ])));
    expect(await fetchEventioContests(now)).toEqual([expect.objectContaining({
      id: "future", durationSeconds: null, url: "https://www.event-io.me/events/future",
    })]);
  });

  it("returns an empty feed without fabricating contests", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(page([])));
    expect(await fetchEventioContests(now)).toEqual([]);
  });

  it("fails on unavailable, redirected or malformed responses", async () => {
    for (const response of [
      new Response("", { status: 503 }),
      new Response("", { status: 302, headers: { Location: "https://example.com/" } }),
      Response.json({ data: [] }),
    ]) {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
      await expect(fetchEventioContests(now)).rejects.toThrow();
    }
  });

  it("bounds pagination even if the upstream keeps advertising more pages", async () => {
    const request = vi.fn().mockImplementation(async () => page([event("cf")], true));
    vi.stubGlobal("fetch", request);
    expect(await fetchEventioContests(now)).toHaveLength(1);
    expect(request).toHaveBeenCalledTimes(5);
  });
  it("shares only fresh successful results and filters out events that have started", async () => {
    vi.useFakeTimers().setSystemTime(now);
    const request = vi.fn().mockImplementation(async () => page([event("soon", { startDate: new Date(now + 60000).toISOString() })]));
    vi.stubGlobal("fetch", request);
    expect(await upcomingContests(now)).toHaveLength(1);
    expect(await upcomingContests(now + 61000)).toEqual([]);
    expect(request).toHaveBeenCalledTimes(1);
    vi.setSystemTime(now + 300001);
    expect(await upcomingContests(now + 300001)).toEqual([]);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("keeps the isolated demo independent of the real API and cache", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("BUILDIT_DEMO_MODE", "1");
    vi.stubEnv("DATABASE_URL", "postgresql://buildit:buildit_local@localhost:5433/buildit_demo");
    vi.stubEnv("APP_URL", "http://localhost:3000");
    vi.stubEnv("AUTH_URL", "http://localhost:3000");
    vi.stubEnv("BUILDIT_DEMO_KEY", "d".repeat(32));
    const request = vi.fn();
    vi.stubGlobal("fetch", request);
    const items = await upcomingContests(now);
    expect(items.map(c => c.name)).toEqual(["Demo practice round", "Demo educational round", "Demo weekend contest"]);
    expect(items.every(c => !c.url)).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });

});

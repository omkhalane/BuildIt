import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CalendarContest } from "../../../../lib/ical";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), upcomingContests: vi.fn() }));
vi.mock("../../../../auth", () => ({ auth: mocks.auth }));
vi.mock("../../../../lib/contests", () => ({ upcomingContests: mocks.upcomingContests }));
vi.mock("../../../../lib/demo-mode", () => ({ demoEnabled: () => false }));

import { GET } from "./route";

const events: CalendarContest[] = [
  { id: "mlh-one", name: "Hackathon", platform: "mlh", category: "Hackathon",
    startTimeSeconds: 1800000000, durationSeconds: 86400, url: "https://mlh.io/" },
  { id: "atcoder-two", name: "AtCoder contest", platform: "atcoder", category: "Coding contest",
    startTimeSeconds: 1800003600, durationSeconds: 7200, url: "https://atcoder.jp/contests/abc123" },
];
const request = (query = "") => new Request("https://buildit.example/api/contests/calendar" + query);

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { githubId: "example" } });
  mocks.upcomingContests.mockResolvedValue(events);
});

describe("contest calendar export", () => {
  it("requires authentication before fetching", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await GET(request())).status).toBe(401);
    expect(mocks.upcomingContests).not.toHaveBeenCalled();
  });
  it("exports the full multi-platform feed as an attachment", async () => {
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/calendar");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const text = await response.text();
    expect(text).toContain("UID:eventio-mlh-one@buildit.local");
    expect(text).toContain("UID:eventio-atcoder-two@buildit.local");
  });
  it("exports only the requested slug", async () => {
    const response = await GET(request("?id=atcoder-two"));
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).toContain("UID:eventio-atcoder-two@buildit.local");
    expect(text).not.toContain("UID:eventio-mlh-one@buildit.local");
  });
  it("rejects malformed slugs and returns 404 for a missing event", async () => {
    expect((await GET(request("?id=bad%0A"))).status).toBe(400);
    expect(mocks.upcomingContests).not.toHaveBeenCalled();
    expect((await GET(request("?id=not-found"))).status).toBe(404);
  });
  it("returns 503 rather than an empty calendar on feed failure", async () => {
    mocks.upcomingContests.mockRejectedValue(new Error("unavailable"));
    expect((await GET(request())).status).toBe(503);
  });
});

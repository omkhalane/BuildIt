import { describe, it, expect } from "vitest";
import { contestCalendar, isContestId, safeContestUrl, type CalendarContest } from "./ical";

const event: CalendarContest = {
  id: "leetcode-weekly-123", name: "Round, test;\rATTENDEE:bad", platform: "leetcode",
  category: "Coding contest", startTimeSeconds: 0, durationSeconds: 7200,
  url: "https://leetcode.com/contest/weekly-123/",
};

describe("Eventio contest calendar", () => {
  it("uses stable source-independent UIDs, UTC times and the organizer URL", () => {
    const s = contestCalendar([event], 0);
    expect(s).toContain("UID:eventio-leetcode-weekly-123@buildit.local");
    expect(s).toContain("DTSTART:19700101T000000Z");
    expect(s).toContain("DTEND:19700101T020000Z");
    expect(s).toContain("SUMMARY:Round\\, test\\;\\nATTENDEE:bad");
    expect(s).not.toContain("\r\nATTENDEE:");
    expect(s).toContain("URL:https://leetcode.com/contest/weekly-123/");
    expect(s).toContain("END:VCALENDAR\r\n");
  });
  it("omits unknown end times and unsafe URLs", () => {
    const s = contestCalendar([{ ...event, durationSeconds: null, url: "https://example.com/\r\nATTENDEE:bad" }], 0);
    expect(s).not.toContain("DTEND:");
    expect(s).not.toContain("URL:");
    expect(safeContestUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeContestUrl("https://user:pass@example.com")).toBeUndefined();
    expect(isContestId("a\r\nATTENDEE:bad")).toBe(false);
    expect(isContestId("abc\n")).toBe(false);
    expect(isContestId(event.id)).toBe(true);
  });
  it("keeps synthetic events separate without external links", () => {
    const s = contestCalendar([event], 0, true);
    expect(s).toContain("UID:demo-leetcode-weekly-123");
    expect(s).not.toContain("https://leetcode.com");
  });
  it("folds long unicode lines at the RFC 5545 75-byte boundary", () => {
    const s = contestCalendar([{ ...event, name: "テスト".repeat(40) }], 0);
    for (const line of s.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });
});

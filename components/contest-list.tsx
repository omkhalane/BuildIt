"use client";

import { useState } from "react";
import { Icon } from "./icon";
import { ProviderLogo } from "./provider-logo";
import type { CalendarContest } from "../lib/ical";

const platformLabels: Record<string, string> = {
  codeforces: "Codeforces", leetcode: "LeetCode", atcoder: "AtCoder",
  codechef: "CodeChef", hackerrank: "HackerRank", geeksforgeeks: "GeeksforGeeks",
  devpost: "Devpost", mlh: "MLH", unstop: "Unstop",
};
function platformLabel(platform: string) {
  return Object.hasOwn(platformLabels, platform) ? platformLabels[platform] : platform;
}

export function ContestList({ items, demo }: { items: CalendarContest[]; demo: boolean }) {
  const [zone, setZone] = useState("Asia/Kolkata");
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("");
  const platforms = [...new Set(items.map(c => c.platform))].sort((a, b) => platformLabel(a).localeCompare(platformLabel(b)));
  const query = search.trim().toLowerCase();
  const filtered = items.filter(c => (!platform || c.platform === platform) &&
    [c.name, platformLabel(c.platform), c.category].some(value => value.toLowerCase().includes(query)));
  const formatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: zone });

  return <>
    <div className="contest-filters">
      <label>Find contest or event<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search events"/></label>
      <label>Platform<select aria-label="Platform" value={platform} onChange={e => setPlatform(e.target.value)}>
        <option value="">All platforms</option>
        {platforms.map(p => <option key={p} value={p}>{platformLabel(p)}</option>)}
      </select></label>
      <label>Time zone<select aria-label="Time zone" value={zone} onChange={e => setZone(e.target.value)}>
        <option value="Asia/Kolkata">India (IST)</option>
        <option value="UTC">UTC</option>
        <option value="Europe/London">London</option>
        <option value="America/New_York">New York</option>
        <option value="Asia/Singapore">Singapore</option>
      </select></label>
    </div>
    <div className="button-row">
      <p role="status">{filtered.length} of {items.length} upcoming events</p>
      <a className="button secondary" href="/api/contests/calendar"><Icon name="clock" width="17"/> Download all (.ics)</a>
    </div>
    <div className="contest-list">
      {filtered.map(c => <article key={c.id} className="contest-row">
        <span className="feature-icon"><ProviderLogo provider={c.platform === "geeksforgeeks" ? "gfg" : c.platform}/></span>
        <div>
          <h3>{c.name}</h3>
          <p>{platformLabel(c.platform)} · {c.category}</p>
          <p>{formatter.format(new Date(c.startTimeSeconds * 1000))}{c.durationSeconds === null
            ? " · End time TBD"
            : " – " + formatter.format(new Date((c.startTimeSeconds + c.durationSeconds) * 1000))}</p>
        </div>
        <div className="button-row">
          <a className="button secondary compact" href={"/api/contests/calendar?id=" + encodeURIComponent(c.id)}><Icon name="plus" width="15"/> Calendar</a>
          {!demo && c.url && <a className="button secondary compact" href={c.url} target="_blank" rel="noopener noreferrer">Details <Icon name="external" width="15"/></a>}
        </div>
      </article>)}
    </div>
    {!filtered.length && <p className="notice">No events match your filters.</p>}
  </>;
}

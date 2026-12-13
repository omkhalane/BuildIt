import {CalendarHeatmap} from "./calendar-heatmap";
import type {Portfolio} from "../lib/portfolio";
export function ContributionCalendar({calendar}:{calendar:NonNullable<Portfolio["githubCalendar"]>}){return <div className="contribution-calendar"><strong>{calendar.total} GitHub contributions</strong><CalendarHeatmap days={calendar.days} label="GitHub contribution" unit="contributions"/><small>GitHub contribution calendar · fetched {calendar.syncedAt.slice(0,10)}. Aggregate counts may include activity GitHub makes visible from private contributions.</small></div>}

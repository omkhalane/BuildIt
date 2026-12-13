import {CalendarHeatmap} from "./calendar-heatmap";
import type {Portfolio} from "../lib/portfolio";
export function ActivityHeatmap({activity}:{activity:NonNullable<Portfolio["githubActivity"]>}){return <div className="activity-heatmap"><strong>{activity.sample} recent public GitHub events</strong><CalendarHeatmap days={activity.days} label="GitHub public events" unit="events"/><small>Last 30 UTC days · up to 300 public events · not the full GitHub contribution calendar</small><small>Fetched {activity.syncedAt.slice(0,10)}</small></div>}

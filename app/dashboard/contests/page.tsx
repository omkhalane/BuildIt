import { ContestList } from "../../../components/contest-list";
import { demoEnabled } from "../../../lib/demo-mode";
import { EVENTIO_CALENDAR, MAX_UPCOMING_EVENTS, upcomingContests } from "../../../lib/contests";
import { Icon } from "../../../components/icon";

export const dynamic = "force-dynamic";

export default async function Contests() {
  let items: Awaited<ReturnType<typeof upcomingContests>> = [];
  let failed = false;
  const demo = demoEnabled();
  try { items = await upcomingContests(); } catch { failed = true; }

  return <main>
    <h1>Contest calendar</h1>
    <p>{demo ? "Fictional contest schedule for the local demo." : "Upcoming coding contests, hackathons and developer events from Eventio. Schedules may change."}</p>
    {!demo && <div className="button-row"><a className="button secondary" href={EVENTIO_CALENDAR} target="_blank" rel="noopener noreferrer">Open Eventio calendar <Icon name="external" width="14"/></a></div>}
    {failed ? <p className="notice error" role="alert">The Eventio feed is unavailable. Please try again later or open the Eventio calendar.</p>
      : !items.length ? <p className="notice">No upcoming events are currently available from Eventio.</p>
      : <>
        {!demo && items.length >= MAX_UPCOMING_EVENTS && <p className="notice">Showing up to {MAX_UPCOMING_EVENTS} events. Open Eventio for the full calendar.</p>}
        <ContestList items={items} demo={demo}/>
      </>}
  </main>;
}

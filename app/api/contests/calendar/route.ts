import { auth } from "../../../../auth";
import { upcomingContests } from "../../../../lib/contests";
import { contestCalendar, isContestId } from "../../../../lib/ical";
import { demoEnabled } from "../../../../lib/demo-mode";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const s = await auth();
  if (!s?.user.githubId) return new Response("Unauthorized", { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (id !== null && !isContestId(id)) return new Response("Invalid contest", { status: 400 });
  try {
    const all = await upcomingContests();
    const items = id === null ? all : all.filter(c => c.id === id);
    if (id !== null && !items.length) return new Response("Contest unavailable", { status: 404 });
    return new Response(contestCalendar(items, Date.now(), demoEnabled()), { headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": "attachment; filename=buildit-contests.ics",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return new Response("Contest feed unavailable", { status: 503 });
  }
}

import {db} from "./db";
export const dailyBudgets={refresh:288,status:48,"github-app":100} as const;
export type BudgetKind=keyof typeof dailyBudgets;
// A bounded number of calls, not a claim about measured infrastructure quotas.
export async function admitDailyBudget(kind:BudgetKind){
 const [r]=await db()`INSERT INTO scheduled_daily_budget(day,kind,attempts)
 VALUES((now() AT TIME ZONE 'UTC')::date,${kind},1)
 ON CONFLICT(day,kind) DO UPDATE SET attempts=scheduled_daily_budget.attempts+1
 WHERE scheduled_daily_budget.attempts<${dailyBudgets[kind]} RETURNING attempts`;
 return Boolean(r);
}
export async function pruneDailyBudgets(){
 await db()`DELETE FROM scheduled_daily_budget WHERE day<(now() AT TIME ZONE 'UTC')::date-7`;
 await db()`DELETE FROM github_webhook_deliveries WHERE delivery_id IN (SELECT delivery_id FROM github_webhook_deliveries WHERE received_at<now()-interval '7 days' ORDER BY received_at LIMIT 1000)`;
 await db()`DELETE FROM tech_fetch_budget WHERE bucket<now()-interval '2 days'`;
}

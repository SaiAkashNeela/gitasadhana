import { storage } from "./storage";

type Kind = "verse" | "wisdom";
type Planned = { date: string; id: string };

/** How far ahead planned days are kept, whatever a caller asks for. */
const KEEP_DAYS = 60;

const keyFor = (kind: Kind) => (kind === "verse" ? "gita_verse_of_the_day" : "gita_daily_wisdom");

/** Local calendar day, `days` from today (0 = today), as the rotation's date key. */
function dayKey(days: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days).toDateString();
}

/**
 * Plans one item per day, today first, without repeats until the pool is exhausted — the
 * rotation the original app used for Verse of the Day and Daily Wisdom (keyed by calendar
 * day here, as the labels promise). Days already planned keep their item, so the app and
 * the home-screen widgets, which are handed the coming days ahead of time, always agree.
 */
export function planDaily<T extends { id: string }>(kind: Kind, items: T[], days = 1): { date: string; item: T }[] {
  if (items.length === 0 || days < 1) return [];
  const key = keyFor(kind);
  const poolKey = `${key}_pool`;
  const planKey = `${key}_plan`;
  const byId = new Map(items.map((i) => [i.id, i]));
  const today = dayKey(0);

  const window = Array.from({ length: Math.max(days, KEEP_DAYS) }, (_, i) => dayKey(i));
  const inWindow = new Set(window);
  const plan = new Map<string, string>();
  for (const p of storage.get<Planned[]>(planKey, [])) {
    if (inWindow.has(p.date) && byId.has(p.id)) plan.set(p.date, p.id);
  }
  // Today's pick from before plans existed still counts.
  const cached = storage.get<Planned | null>(key, null);
  if (!plan.has(today) && cached?.date === today && byId.has(cached.id)) plan.set(today, cached.id);

  let pool = storage.get<string[]>(poolKey, []);
  for (const date of window.slice(0, days)) {
    if (plan.has(date)) continue;
    const planned = new Set(plan.values());
    let unseen = items.filter((it) => !pool.includes(it.id) && !planned.has(it.id));
    if (unseen.length === 0) {
      pool = [];
      unseen = items.filter((it) => !planned.has(it.id));
      if (unseen.length === 0) unseen = items;
    }
    const chosen = unseen[Math.floor(Math.random() * unseen.length)];
    pool = [...pool, chosen.id];
    plan.set(date, chosen.id);
  }

  storage.set(poolKey, pool);
  storage.set(
    planKey,
    window.filter((d) => plan.has(d)).map((date) => ({ date, id: plan.get(date)! })),
  );
  storage.set(key, { date: today, id: plan.get(today)! });
  return window.slice(0, days).map((date) => ({ date, item: byId.get(plan.get(date)!)! }));
}

/** Today's item of the daily rotation. */
export function pickDaily<T extends { id: string }>(kind: Kind, items: T[]): T | null {
  return planDaily(kind, items, 1)[0]?.item ?? null;
}

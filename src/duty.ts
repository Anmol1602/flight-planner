import type { Timetable, Leg } from "./types";

// Zero is a valid wait, so use null for an illegal duty.
export function dutyWait(table: Timetable, id: string): number | null {
  if (!Object.hasOwn(table.proposals, id)) return null;
  const route = table.proposals[id];
  if (route.length < 1 || route.length > 3) return null;

  let previous: Leg | undefined;
  let start = 0;
  let wait = 0;
  for (const key of route) {
    const leg = table.legs.get(key);
    if (!leg) return null;
    if (previous) {
      const gap = leg.depart - previous.arrive;
      if (previous.destination !== leg.origin || gap < 15) return null;
      wait += gap;
    } else {
      start = leg.depart;
    }
    if (leg.arrive - start > 90) return null;
    previous = leg;
  }
  return wait;
}

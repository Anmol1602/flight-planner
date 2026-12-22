import { dutyWait } from "./duty";
import type { Timetable, Plan } from "./types";

export function validatePlan(table: Timetable, value: unknown): value is Plan {
  if (!value || typeof value !== "object") return false;
  const { snapshot, selected, uncovered, status } = value as Partial<Plan>;
  if (snapshot !== table.snapshot || !Array.isArray(selected) || selected.length > 2 ||
      !Array.isArray(uncovered)) return false;

  const remaining = new Set(table.legs.keys());
  for (const id of selected) {
    if (typeof id !== "string" || dutyWait(table, id) === null) return false;
    for (const leg of table.proposals[id]) {
      if (!remaining.delete(leg)) return false;
    }
  }
  if (status !== (remaining.size === 0 ? "COMPLETE" : "PARTIAL")) return false;
  for (const id of uncovered) {
    if (!remaining.delete(id)) return false;
  }
  return remaining.size === 0;
}

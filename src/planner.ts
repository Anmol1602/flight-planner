import { selectDuties } from "./optimizer";
import { validatePlan } from "./validator";
import type { Input, Plan, Timetable } from "./types";

function solve(table: Timetable): Plan {
  const selected = selectDuties(table);
  const covered = new Set(selected.flatMap(id => table.proposals[id]));
  const uncovered = [...table.legs.keys()].filter(id => !covered.has(id));
  const plan: Plan = {
    snapshot: table.snapshot, selected, uncovered,
    status: uncovered.length ? "PARTIAL" : "COMPLETE",
  };
  if (!validatePlan(table, plan)) throw new Error("Invalid plan for " + table.snapshot);
  return plan;
}

export function planDay(input: Input): { plans: Plan[] } {
  const legs = new Map(input.legs.map(leg => [leg.id, leg]));
  const proposals = input.proposals;
  const plans = [solve({ snapshot: "base", legs, proposals })];
  for (const { name, leg, depart, arrive } of input.updates) {
    const current = legs.get(leg);
    if (!current) throw new Error("Unknown flight " + leg);
    legs.set(leg, { ...current, depart, arrive });
    plans.push(solve({ snapshot: name, legs, proposals }));
  }
  return { plans };
}

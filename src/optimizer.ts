import { dutyWait } from "./duty";
import type { Timetable } from "./types";

interface Duty {
  id: string;
  legs: string[];
  wait: number;
}

interface Choice {
  duties: Duty[];
  coverage: number;
  wait: number;
}

function better(a: Choice, b: Choice): boolean {
  if (a.coverage !== b.coverage) return a.coverage > b.coverage;
  if (a.duties.length !== b.duties.length) return a.duties.length < b.duties.length;
  return a.wait < b.wait;
}

export function selectDuties(table: Timetable): string[] {
  const legal: Duty[] = [];
  for (const [id, legs] of Object.entries(table.proposals)) {
    const wait = dutyWait(table, id);
    if (wait !== null) legal.push({ id, legs, wait });
  }

  let best: Choice = { duties: [], coverage: 0, wait: 0 };
  function consider(...duties: Duty[]) {
    const choice = {
      duties,
      coverage: duties.reduce((sum, d) => sum + d.legs.length, 0),
      wait: duties.reduce((sum, d) => sum + d.wait, 0),
    };
    if (better(choice, best)) best = choice;
  }

  for (const [i, first] of legal.entries()) {
    consider(first);
    for (const second of legal.slice(i + 1)) {
      if (!first.legs.some(id => second.legs.includes(id))) consider(first, second);
    }
  }
  return best.duties.map(d => d.id);
}

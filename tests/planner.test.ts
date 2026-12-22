import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { planDay } from "../src/planner";
import { validatePlan } from "../src/validator";
import type { Input, Timetable } from "../src/types";
import { readFileSync } from "node:fs";

test("six flights: waiting breaks ties before and after F3 is delayed", () => {
  const input: Input = JSON.parse(readFileSync("examples/six-flights.json", "utf8"));
  const plans = planDay(input).plans.map(plan => ({
    ...plan, selected: plan.selected.sort(), uncovered: plan.uncovered.sort(),
  }));
  assert.deepEqual(plans, [
    { snapshot: "base", selected: ["D1", "D4"], uncovered: ["F4"], status: "PARTIAL" },
    { snapshot: "delay-F3", selected: ["D2", "D4"], uncovered: ["F3", "F4"], status: "PARTIAL" },
  ]);
});

function chain(proposals: Input["proposals"]): Input {
  const legs = [..."abcde"].map((id, i) => ({
    id, origin: String(i), destination: String(i + 1),
    depart: i * 30, arrive: i * 30 + 15,
  }));
  return { legs, proposals, updates: [] };
}

function pick(input: Input) {
  return planDay(input).plans[0].selected.sort();
}

test("CLI covers all five flights then accepts either tied result", () => {
  const output = execFileSync(process.execPath, ["dist/src/index.js", "examples/input.json"], { encoding: "utf8" });
  const { plans } = JSON.parse(output);
  assert.equal(plans.length, 2);
  assert.deepEqual(plans[0], { snapshot: "base", selected: ["P1", "P4"], uncovered: [], status: "COMPLETE" });
  const alternative = plans[1].selected.includes("P3");
  assert.deepEqual(plans[1], {
    snapshot: "delay-L3", selected: [alternative ? "P3" : "P2", "P4"],
    uncovered: [alternative ? "L1" : "L3"], status: "PARTIAL",
  });
});

test("15 minutes and 90 minutes are inclusive, 14 and 91 fail", () => {
  const input = chain({ duty: ["a", "b"] });
  input.legs[1].arrive = 90;
  assert.deepEqual(pick(input), ["duty"]);
  input.legs[1].depart = 29;
  assert.deepEqual(pick(input), []);
  input.legs[1].depart = 30;
  input.legs[1].arrive = 91;
  assert.deepEqual(pick(input), []);
});

test("single flights must fit the shift", () => {
  const input = chain({ single: ["a"] });
  input.legs[0].arrive = 91;
  assert.deepEqual(pick(input), []);
});

test("station mismatch and reversed proposal order are illegal", () => {
  assert.deepEqual(pick(chain({ mismatch: ["a", "c"], reversed: ["b", "a"] })), []);
});

test("longest first loses coverage", () => {
  assert.deepEqual(pick(chain({
    longest: ["a", "b", "c"], left: ["a", "b"], right: ["c", "d"],
  })), ["left", "right"]);
});

test("one crew wins a coverage tie even with more waiting", () => {
  assert.deepEqual(pick(chain({ first: ["a"], second: ["b"], both: ["a", "b"] })), ["both"]);
});

test("lower waiting wins with equal crew count and coverage", () => {
  const input = chain({ slow: ["a", "b"], fast: ["b", "c"] });
  input.legs[0].arrive = 10;
  assert.deepEqual(pick(input), ["fast"]);
});

test("updates accumulate and do not mutate the input", () => {
  const input = chain({ ab: ["a", "b"], cd: ["c", "d"] });
  input.updates = [
    { name: "first", leg: "a", depart: 0, arrive: 16 },
    { name: "second", leg: "c", depart: 60, arrive: 76 },
  ];
  const before = structuredClone(input);
  assert.deepEqual(planDay(input).plans.map(p => [p.snapshot, p.selected]),
    [["base", ["ab", "cd"]], ["first", ["cd"]], ["second", []]]);
  assert.deepEqual(input, before);
});

test("empty timetable is complete and no proposals leave all flights uncovered", () => {
  assert.deepEqual(planDay({ legs: [], proposals: {}, updates: [] }).plans,
    [{ snapshot: "base", selected: [], uncovered: [], status: "COMPLETE" }]);
  assert.deepEqual(planDay(chain({})).plans[0],
    { snapshot: "base", selected: [], uncovered: [..."abcde"], status: "PARTIAL" });
});

test("validator checks feasibility independently of optimality", () => {
  const { legs, proposals } = chain({
    a: ["a"], b: ["b"], c: ["c"], ab: ["a", "b"], bad: ["a", "e"],
  });
  const table: Timetable = { snapshot: "base", legs: new Map(legs.map(l => [l.id, l])), proposals };
  const valid = { snapshot: "base", selected: ["a"], uncovered: [..."edcb"], status: "PARTIAL" };
  assert.ok(validatePlan(table, valid));
  for (const change of [
    { snapshot: "wrong" }, { selected: ["toString"] }, { status: "COMPLETE" },
    { selected: ["a", "a"] }, { selected: ["a", "ab"], uncovered: [..."cde"] },
    { selected: ["a", "b", "c"], uncovered: ["d", "e"] },
    { selected: ["bad"], uncovered: [..."bcd"] },
    { uncovered: [..."bcdeee"] }, { uncovered: [..."bcd"] }, { uncovered: [..."bcda"] },
  ]) assert.equal(validatePlan(table, { ...valid, ...change }), false, JSON.stringify(change));
});

## Q1. How does the planner choose between duties?

My selection is an exhaustive search with a three-level comparison.

First, I keep only the valid duties. For each one, I note which flights it covers and how long the crew waits between them.

Then I try every option: no duty at all, each duty on its own, and every pair of duties. If two duties in a pair share a flight, I throw that pair away, because one flight can't be flown by two crews.

For each option left, I work out three numbers: flights covered, crews used and total waiting time. I compare it with the best plan so far. **More flights wins. If that's tied, fewer crews wins. If that's also tied, less waiting wins.** After checking everything, the best plan is my answer.

**In the [Q2 example below](#q2-six-flight-example):** D1 + D3 covers 5 flights with 55 minutes of waiting. D1 + D4 also covers 5 with 2 crews, but waits only 50, so it replaces D1 + D3.

**What if all three are tied?** I keep the first one I found. If the output has to be the same every time, I'd sort the duty IDs first, so the order of the input doesn't matter.

**What's the time complexity?** With two crews, the number of pairs grows with the square of the number of duties. Each duty has at most three flights, so checking a pair is very cheap.

**What if there are K crews?** I'd pick up to K duties using backtracking, and stop a branch as soon as two duties share a flight. It grows quickly, so for large inputs I'd use integer programming.

**What happens after an update?** I apply the change on top of the earlier ones, check all duties again and rerun the same selection. A duty that was invalid before can also become valid.

### Code references

| Operation | Code |
| --- | --- |
| Check duty rules and sum waiting time | [`dutyWait`](src/duty.ts#L4-L26) |
| Filter proposals | [`selectDuties`](src/optimizer.ts#L22-L27) |
| Initialize the empty plan and score candidates | [`consider` and initial selection](src/optimizer.ts#L29-L37) |
| Check single duties and non-overlapping pairs | [`selectDuties` loops](src/optimizer.ts#L39-L45) |
| Compare coverage, crew count and waiting time | [`better`](src/optimizer.ts#L16-L20) |
| Apply cumulative updates | [`planDay`](src/planner.ts#L17-L28) |
| Recalculate and check each result | [`solve`](src/planner.ts#L5-L15) and [`validatePlan`](src/validator.ts#L4-L22) |

## Q2. Six-flight example

"Say I have six flights and two crews."

| Flight | Route     | Time   |
| ------ | --------- | ------ |
| F1     | DEL → JAI | 0–20   |
| F2     | JAI → BOM | 40–60  |
| F3     | BOM → GOA | 75–90  |
| F4     | DEL → AGR | 10–30  |
| F5     | AGR → LKO | 50–70  |
| F6     | LKO → PAT | 85–105 |

**Step 1: filter the duties**

| Duty | Flights    | Result                              | Waiting |
| ---- | ---------- | ----------------------------------- | ------- |
| D1   | F1, F2, F3 | Valid                               | 35      |
| D2   | F1, F2     | Valid                               | 20      |
| D3   | F4, F5     | Valid                               | 20      |
| D4   | F5, F6     | Valid                               | 15      |
| D5   | F4, F5, F6 | Invalid, lasts 95 minutes           | n/a     |
| D6   | F3, F4     | Invalid, GOA doesn't connect to DEL | n/a     |

**Step 2: try the pairs**

| Pair        | Covered | Waiting |
| ----------- | ------- | ------- |
| D1 + D3     | 5       | 55      |
| **D1 + D4** | **5**   | **50**  |
| D2 + D3     | 4       | 40      |
| D2 + D4     | 4       | 35      |

D1 + D2 and D3 + D4 are rejected because they share flights.

"D1 + D3 and D1 + D4 both cover five flights with two crews. So the tie goes to waiting time, and **D1 + D4 wins**. F4 stays uncovered."

**Step 3: add a delay**

"Now F3 lands at 95 instead of 90. D1 becomes 95 minutes long, so it's invalid. I run the search again, and **D2 + D4 wins** with four flights and 35 minutes of waiting. F3 and F4 are uncovered."

## Q3. Design choice and supporting test

I chose exhaustive search over longest first greedy because it guarantees the best result. The test [`longest first loses coverage`](tests/planner.test.ts#L65-L69) catches a mistake if my algorithm skips valid pairs and covers 3 flights instead of 4.

### How the test works

The test I'd point to is [`longest first loses coverage`](tests/planner.test.ts#L65-L69). It sets up three duties: one called `longest`, which covers flights a, b and c, and two shorter ones, `left` with a and b, and `right` with c and d.

| Duty      | Flights | Coverage |
| --------- | ------- | -------- |
| `longest` | a, b, c | 3        |
| `left`    | a, b    | 2        |
| `right`   | c, d    | 2        |

Taking the longest duty first looks sensible, but it blocks both of the others because each shares a flight with it. That leaves only three flights covered. `left` and `right` don't overlap, so together they cover all four.

The test expects my program to return `left` and `right`. If I had made a mistake and simply grabbed the longest duty first, it would return only `longest`, and the test would fail. It would also catch a search that never gets as far as checking that pair.

```typescript
test("longest first loses coverage", () => {
  assert.deepEqual(pick(chain({
    longest: ["a", "b", "c"], left: ["a", "b"], right: ["c", "d"],
  })), ["left", "right"]);
});
```

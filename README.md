# Two-crew flight planner

Use Node.js 22 and npm. Run these commands from the project directory.

## Install and run

```sh
npm ci
npm run build
npm start --silent -- examples/input.json
```

Replace `examples/input.json` with any well-formed assignment input. Quote paths containing spaces. The CLI writes one JSON object to standard output. Errors go to standard error with a nonzero exit code.

## Run tests

```sh
npm test
```

This compiles the TypeScript sources and runs the Node.js test suite, including a CLI check against the supplied sample.

## Input and results

The example shows the three input fields. Times are integer minutes from midnight.

- `legs` lists flights with IDs, stations and times.
- `proposals` maps duty IDs to ordered flight IDs.
- `updates` replaces a flight's departure and arrival times. Each change carries forward.

The output contains a `plans` array with the base timetable first, followed by each named update. Each entry lists selected duties, uncovered flight IDs and a coverage status. The example starts with five flights covered and falls to four after the delay.

## Programmatic use

Import `planDay(input)` from `src/planner.ts` to process all snapshots. Import `validatePlan(table, candidate)` from `src/validator.ts` to check one proposed result. Supply the current snapshot name, a Map of current flights keyed by ID and the proposals as defined by `Timetable` in `src/types.ts`. The validator returns a boolean and accepts feasible plans even if another plan scores higher.

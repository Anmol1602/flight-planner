import { readFileSync } from "node:fs";
import { planDay } from "./planner";

try {
  const path = process.argv[2];
  if (!path || process.argv.length !== 3) throw new Error("Usage: npm start -- <input.json>");
  const input = JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
  console.log(JSON.stringify(planDay(input), null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}

export interface Leg {
  id: string;
  origin: string;
  destination: string;
  depart: number;
  arrive: number;
}

export interface Input {
  legs: Leg[];
  proposals: Record<string, string[]>;
  updates: { name: string; leg: string; depart: number; arrive: number }[];
}

export interface Timetable {
  snapshot: string;
  legs: ReadonlyMap<string, Leg>;
  proposals: Input["proposals"];
}

export interface Plan {
  snapshot: string;
  selected: string[];
  uncovered: string[];
  status: "COMPLETE" | "PARTIAL";
}

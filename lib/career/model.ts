export const start = "2026-12-01";
export const baseline = 800;
export const pillars = [
  {
    name: "DSA + Competitive Programming",
    short: "Competitive programming",
    focus:
      "Timed contests, upsolving and a written explanation of each missed idea.",
    tasks: [
      "Complete 5 focused morning CP sessions",
      "Participate in 2 contests / virtual contests",
      "Upsolve and document at least 3 problems",
    ],
  },
  {
    name: "Backend Engineering + AI",
    short: "Backend + AI",
    focus:
      "Build a FastAPI feature from its SQL query through tests and deployment.",
    tasks: [
      "Implement FastAPI endpoints independently",
      "Write and optimize SQL queries",
      "Add tests, validation and error handling to a real feature",
    ],
  },
  {
    name: "Quant Development",
    short: "Quant development",
    focus:
      "Implement one C++20 systems concept and check a probability result in code.",
    tasks: [
      "Complete 3 C++ / systems learning sessions",
      "Complete 2 probability or mathematics sessions",
      "Implement one small concept independently",
    ],
  },
];
export const defaultPlan = {
  target: 1600,
  deadline: "2027-04-30",
  checkpoint: "2026-12-31",
  focuses: pillars.map((p) => p.focus),
};
export type Plan = typeof defaultPlan;
export type Review = { worked: string; blocked: string; next: string };
export type Entry = {
  key: string;
  value: number | boolean | Plan | Review | string[];
  version: number;
};
export type Records = Record<string, Entry>;
export const ranks = [
  [0, "Newbie"],
  [1200, "Pupil"],
  [1400, "Specialist"],
  [1600, "Expert"],
  [1900, "Candidate Master"],
  [2100, "Master"],
  [2300, "International Master"],
  [2400, "Grandmaster"],
  [2600, "International Grandmaster"],
  [3000, "Legendary Grandmaster"],
] as const;
export function rank(value: number) {
  return [...ranks].reverse().find(([min]) => value >= min)?.[1] ?? "Newbie";
}
export const timestamp = (day: string) => Date.parse(day + "T00:00:00Z");
export const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export function todayIST() {
  return new Date(Date.now() + 19800000).toISOString().slice(0, 10);
}
export const addDays = (day: string, days: number) =>
  dayKey(timestamp(day) + days * 86400000);
export const monday = (day: string) =>
  addDays(day, -((new Date(timestamp(day)).getUTCDay() + 6) % 7));
export const shortDate = (day: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(timestamp(day));
export function validDay(s: unknown): s is string {
  return (
    typeof s === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(timestamp(s)) &&
    dayKey(timestamp(s)) === s
  );
}
export function pace(plan: Plan, day: string) {
  const ratio = Math.max(
    0,
    Math.min(
      1,
      (timestamp(day) - timestamp(start)) /
        (timestamp(plan.deadline) - timestamp(start)),
    ),
  );
  return Math.round(baseline + (plan.target - baseline) * ratio);
}
export function history(records: Records) {
  const points = new Map<string, number>([[start, baseline]]);
  Object.values(records).forEach((e) => {
    if (e.key.startsWith("rating/") && typeof e.value === "number")
      points.set(e.key.slice(7), e.value);
  });
  return [...points]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, rating]) => ({ date, rating }));
}
export function total(records: Records, week: string) {
  return Array.from(
    { length: 9 },
    (_, i) => records["task/" + week + "/" + i]?.value === true,
  ).filter(Boolean).length;
}
export function validEntry(key: string, value: unknown, today: string) {
  const [kind, date, id, ...rest] = key.split("/");
  if (/^month\/(2026-12|2027-0[1-4])$/.test(key))
    return (
      Array.isArray(value) &&
      value.length === 3 &&
      value.every(
        (s) => typeof s === "string" && s.trim().length > 0 && s.length <= 400,
      )
    );
  if (key === "plan") {
    const p = value as Plan | null;
    return (
      p &&
      Number.isInteger(p.target) &&
      p.target > baseline &&
      p.target <= 5000 &&
      validDay(p.deadline) &&
      p.deadline > start &&
      p.deadline <= "2099-12-31" &&
      validDay(p.checkpoint) &&
      p.checkpoint >= start &&
      p.checkpoint <= p.deadline &&
      Array.isArray(p.focuses) &&
      p.focuses.length === 3 &&
      p.focuses.every(
        (s) => typeof s === "string" && s.trim().length > 0 && s.length <= 300,
      )
    );
  }
  if (!validDay(date) || date > today || rest.length) return false;
  if (kind === "rating")
    return (
      id === undefined &&
      date >= start &&
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 0 &&
      value <= 5000
    );
  if (date < monday(start) || date !== monday(date)) return false;
  if (kind === "task")
    return /^[0-8]$/.test(id ?? "") && typeof value === "boolean";
  if (kind === "review" && id === undefined && addDays(date, 7) <= today) {
    const review = value as Review | null;
    return (
      review &&
      ["worked", "blocked", "next"].every(
        (k) =>
          typeof review[k as keyof Review] === "string" &&
          review[k as keyof Review].length <= 1600,
      ) &&
      Object.values(review).some((s) => typeof s === "string" && s.trim())
    );
  }
  return false;
}

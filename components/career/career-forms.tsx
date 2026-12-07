import { useState, type FormEvent } from "react";
import {
  addDays,
  defaultPlan,
  monday,
  pillars,
  rank,
  shortDate,
  start,
  type Entry,
  type Plan,
  type Records,
  type Review,
} from "@/lib/career/model";

export type Save = (
  key: string,
  value: Entry["value"],
  version: number,
) => Promise<boolean>;
type FormProps = { records: Records; save: Save; busy: boolean };
export function RatingForm({
  today,
  current,
  records,
  save,
  busy,
  close,
}: { today: string; current: number; close: () => void } & FormProps) {
  const [date, setDate] = useState(today);
  const [value, setValue] = useState(
    String(records["rating/" + today]?.value ?? current),
  );
  const [version, setVersion] = useState(
    records["rating/" + today]?.version ?? 0,
  );
  function selectDate(d: string) {
    setDate(d);
    setVersion(records["rating/" + d]?.version ?? 0);
    setValue(String(records["rating/" + d]?.value ?? current));
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await save("rating/" + date, Number(value), version)) close();
  }
  return (
    <form className="editor" onSubmit={submit}>
      <h3>Record a rating</h3>
      <div className="fields">
        <label>
          Date
          <input
            type="date"
            required
            min={start}
            max={today}
            value={date}
            onChange={(e) => selectDate(e.target.value)}
          />
        </label>
        <label>
          Codeforces rating
          <input
            type="number"
            min="0"
            max="5000"
            step="1"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
      </div>
      <input
        type="range"
        aria-label="Adjust Codeforces rating"
        min="0"
        max={Math.max(2600, Number(value) || 0)}
        value={Number(value) || 0}
        onChange={(e) => setValue(e.target.value)}
      />
      <p className="muted">
        {rank(Number(value))}
        {records["rating/" + date] ? " · Editing this date’s saved rating" : ""}
      </p>
      <div className="actions">
        <button disabled={busy} className="primary">
          Save rating
        </button>
        <button type="button" onClick={close}>
          Cancel
        </button>
      </div>
    </form>
  );
}
export function PlanForm({ records, save, busy }: FormProps) {
  const saved = (records.plan?.value ?? defaultPlan) as Plan;
  const [p, set] = useState<Plan>(saved),
    [version, setVersion] = useState(records.plan?.version ?? 0);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await save("plan", p, version)) setVersion(version + 1);
  }
  return (
    <form className="panel form" onSubmit={submit}>
      <h2>Targets and focus</h2>
      <div className="fields">
        <label>
          Stretch rating
          <input
            required
            type="number"
            min="801"
            max="5000"
            value={p.target || ""}
            onChange={(e) => set({ ...p, target: Number(e.target.value) })}
          />
        </label>
        <label>
          Target date
          <input
            required
            type="date"
            min={addDays(start, 1)}
            max="2099-12-31"
            value={p.deadline}
            onChange={(e) => set({ ...p, deadline: e.target.value })}
          />
        </label>
        <label>
          Checkpoint
          <input
            type="date"
            required
            min={start}
            max={p.deadline}
            value={p.checkpoint}
            onChange={(e) => set({ ...p, checkpoint: e.target.value })}
          />
        </label>
      </div>
      {pillars.map((v, i) => (
        <label key={v.short}>
          {v.short}
          <textarea
            required
            maxLength={300}
            value={p.focuses[i]}
            onChange={(e) =>
              set({
                ...p,
                focuses: p.focuses.map((s, j) =>
                  j === i ? e.target.value : s,
                ),
              })
            }
          />
        </label>
      ))}
      <button className="primary" disabled={busy}>
        Save plan
      </button>
    </form>
  );
}
export function WeekPicker({
  week,
  setWeek,
  min,
  max,
}: {
  week: string;
  setWeek: (w: string) => void;
  min: string;
  max: string;
}) {
  return (
    <div className="week-picker">
      <button
        aria-label="Previous week"
        disabled={week <= min}
        onClick={() => setWeek(addDays(week, -7))}
      >
        ‹
      </button>
      <label>
        <span>
          {shortDate(week)} – {shortDate(addDays(week, 6))}
        </span>
        <input
          aria-label="Select week"
          type="date"
          min={min}
          max={addDays(max, 6)}
          value={week}
          onChange={(e) => {
            if (e.target.value)
              setWeek([min, monday(e.target.value), max].sort()[1]);
          }}
        />
      </label>
      <button
        aria-label="Next week"
        disabled={week >= max}
        onClick={() => setWeek(addDays(week, 7))}
      >
        ›
      </button>
    </div>
  );
}
export function ReviewForm({
  week,
  records,
  save,
  busy,
}: FormProps & { week: string }) {
  const key = "review/" + week,
    blank: Review = { worked: "", blocked: "", next: "" };
  const [draft, setDraft] = useState<Review>(
    (records[key]?.value as Review) ?? blank,
  );
  const [version, setVersion] = useState(records[key]?.version ?? 0);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await save(key, draft, version)) setVersion(version + 1);
  }
  return (
    <form className="panel form" onSubmit={submit}>
      <div className="card-head">
        <h2>Review notes</h2>
        <span className="tag">
          {records[key] ? "Saved review" : "Open review"}
        </span>
      </div>
      {(
        [
          ["worked", "What went well?"],
          ["blocked", "What held you back?"],
          ["next", "What will you change this week?"],
        ] as const
      ).map(([field, label]) => (
        <label key={field}>
          {label}
          <textarea
            maxLength={1600}
            value={draft[field]}
            onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
          />
        </label>
      ))}
      <button
        disabled={busy || !Object.values(draft).some((s) => s.trim())}
        className="primary"
      >
        Save review
      </button>
    </form>
  );
}

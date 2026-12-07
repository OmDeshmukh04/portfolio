import { useState } from "react";
import { pillars, type Records } from "@/lib/career/model";
import { months } from "@/lib/career/months";
import type { Save } from "./career-forms";

export default function MonthlyPlan({
  today,
  records,
  save,
  busy,
}: {
  today: string;
  records: Records;
  save: Save;
  busy: boolean;
}) {
  const initial =
    months.find((m) => m.key === today.slice(0, 7)) ??
    (today < months[0].key ? months[0] : months[months.length - 1]);
  const [month, setMonth] = useState(initial.key);
  const item = months.find((m) => m.key === month)!;
  return (
    <section className="panel form">
      <div>
        <div className="kicker">December – April</div>
        <h2>Monthly milestones</h2>
      </div>
      <div className="month-tabs" aria-label="Plan month">
        {months.map((m) => (
          <button
            key={m.key}
            aria-pressed={m.key === month}
            onClick={() => setMonth(m.key)}
          >
            {m.label.slice(0, 3)}
          </button>
        ))}
      </div>
      <MonthEditor
        key={month}
        item={item}
        records={records}
        save={save}
        busy={busy}
      />
    </section>
  );
}
function MonthEditor({
  item,
  records,
  save,
  busy,
}: {
  item: (typeof months)[number];
  records: Records;
  save: Save;
  busy: boolean;
}) {
  const key = "month/" + item.key;
  const [draft, setDraft] = useState(
    (records[key]?.value as string[] | undefined) ?? item.goals,
  );
  const [version, setVersion] = useState(records[key]?.version ?? 0);
  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await save(key, draft, version)) setVersion(version + 1);
      }}
    >
      {pillars.map((p, i) => (
        <label key={p.name}>
          {p.short}
          <textarea
            required
            maxLength={400}
            value={draft[i]}
            onChange={(e) =>
              setDraft(draft.map((s, j) => (i === j ? e.target.value : s)))
            }
          />
        </label>
      ))}
      <button className="primary" disabled={busy}>
        Save {item.label} milestones
      </button>
    </form>
  );
}

import {
  addDays,
  monday,
  shortDate,
  start,
  total,
  type Records,
} from "@/lib/career/model";

export function WeekHistory({
  records,
  thisWeek,
  select,
}: {
  records: Records;
  thisWeek: string;
  select: (week: string) => void;
}) {
  const weeks = Array.from({ length: 6 }, (_, i) =>
    addDays(thisWeek, -7 * i),
  ).filter((w) => w >= monday(start));
  return (
    <section className="panel">
      <div className="card-head">
        <h2>Weekly progress</h2>
        <span className="tag">Goal · 9 per week</span>
      </div>
      <div className="week-history">
        {weeks.map((w) => {
          const logged = Object.keys(records).some(
            (k) => k.startsWith("task/" + w + "/") || k === "review/" + w,
          );
          const n = total(records, w);
          return (
            <button key={w} onClick={() => select(w)}>
              <span>{shortDate(w)}</span>
              <progress max="9" value={n} />
              <small>{logged || w === thisWeek ? n + "/9" : "No entry"}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}

import {
  baseline,
  shortDate,
  start,
  timestamp,
  type Plan,
} from "@/lib/career/model";

export function RatingTrend({
  points,
  plan,
}: {
  points: { date: string; rating: number }[];
  plan: Plan;
}) {
  const last = points[points.length - 1];
  const end = Math.max(timestamp(plan.deadline), timestamp(last.date));
  const values = [baseline, plan.target, ...points.map((p) => p.rating)];
  const bottom = Math.max(
    0,
    Math.floor((Math.min(...values) - 60) / 200) * 200,
  );
  const top = Math.max(
    bottom + 400,
    Math.ceil(Math.max(...values) / 200) * 200,
  );
  const x = (date: string) =>
    48 +
    (570 * (timestamp(date) - timestamp(start))) / (end - timestamp(start));
  const y = (v: number) => 16 + (150 * (top - v)) / (top - bottom);
  const ticks = Array.from(
    { length: 5 },
    (_, i) => bottom + ((top - bottom) * i) / 4,
  );
  return (
    <div>
      <svg
        className="trend"
        viewBox="0 0 640 200"
        role="img"
        aria-label={`Codeforces progress. Latest ${last.rating} on ${shortDate(last.date)}. Target ${plan.target} by ${shortDate(plan.deadline)}.`}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line
              x1="48"
              x2="618"
              y1={y(v)}
              y2={y(v)}
              stroke="#dce5ea"
              strokeDasharray="3 5"
            />
            <text x="36" y={y(v) + 4} textAnchor="end">
              {Math.round(v)}
            </text>
          </g>
        ))}
        <path
          d={`M48,${y(baseline)} L${x(plan.deadline)},${y(plan.target)}`}
          fill="none"
          stroke="#6575b4"
          strokeWidth="2.5"
          strokeDasharray="8 6"
        />
        <circle
          cx={x(plan.deadline)}
          cy={y(plan.target)}
          r="4"
          fill="white"
          stroke="#6575b4"
          strokeWidth="2"
        />
        <polyline
          points={points.map((p) => x(p.date) + "," + y(p.rating)).join(" ")}
          fill="none"
          stroke="#087864"
          strokeWidth="3"
        />
        {points.map((p) => (
          <circle
            key={p.date}
            cx={x(p.date)}
            cy={y(p.rating)}
            r="4.5"
            fill="#087864"
            stroke="white"
            strokeWidth="1.5"
          >
            <title>
              {shortDate(p.date)} · {p.rating}
            </title>
          </circle>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((fraction, i) => (
          <text
            key={i}
            x={48 + 570 * fraction}
            y="190"
            textAnchor={i === 4 ? "end" : i === 0 ? "start" : "middle"}
          >
            {shortDate(
              new Date(timestamp(start) + (end - timestamp(start)) * fraction)
                .toISOString()
                .slice(0, 10),
            )}
          </text>
        ))}
      </svg>
      <details className="values">
        <summary>Rating history ({points.length})</summary>
        <ul>
          {[...points].reverse().map((p) => (
            <li key={p.date}>
              <time>{p.date}</time>
              <strong>{p.rating}</strong>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

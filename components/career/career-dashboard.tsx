"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Activity,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  Code2,
  Flag,
  ListChecks,
  Settings2,
  Layers3,
} from "lucide-react";
import {
  addDays,
  baseline,
  defaultPlan,
  history,
  monday,
  pace,
  pillars,
  rank,
  ranks,
  shortDate,
  start,
  todayIST,
  total,
  type Entry,
  type Plan,
  type Records,
} from "@/lib/career/model";
import {
  PlanForm,
  RatingForm,
  ReviewForm,
  WeekPicker,
  type Save,
} from "./career-forms";
import { WeekHistory } from "./week-history";
import MonthlyPlan from "./monthly-plan";
import { RatingTrend } from "./rating-trend";

const tabs = [
  { id: "overview", name: "Overview", icon: ChartNoAxesCombined },
  { id: "review", name: "Monday reviews", icon: CalendarDays },
  { id: "plan", name: "Edit plan", icon: Settings2 },
] as const;
type Tab = (typeof tabs)[number]["id"];
const headings = {
  overview: "Career dashboard",
  review: "Monday reviews",
  plan: "Your plan",
};
const minWeek = monday(start);
const icons = [Code2, Layers3, Activity];
function selectedTab(): Tab {
  return (
    tabs.find((t) => "#" + t.id === window.location.hash)?.id ?? "overview"
  );
}

export default function Dashboard() {
  const [today, setToday] = useState(todayIST),
    thisWeek = monday(today),
    lastWeek = addDays(thisWeek, -7);
  const [tab, setTab] = useState<Tab>("overview"),
    [week, setWeek] = useState(thisWeek),
    [reviewWeek, setReviewWeek] = useState(lastWeek);
  const [records, setRecords] = useState<Records>({}),
    [status, setStatus] = useState<"loading" | "ready" | "auth" | "error">(
      "loading",
    );
  const [notice, setNotice] = useState(""),
    [problem, setProblem] = useState(""),
    [busy, setBusy] = useState(false),
    [editRating, setEditRating] = useState(false);
  const lock = useRef(false),
    account = useRef(""),
    lastFetch = useRef(0);
  const [loaded, setLoaded] = useState(false);
  const [passphrase, setPassphrase] = useState("");
  const [sessionBusy, setSessionBusy] = useState(false);
  const merge = useCallback(
    (rows: Entry[]) =>
      setRecords((old) => {
        const next = { ...old };
        for (const row of rows) {
          if (!next[row.key] || next[row.key].version <= row.version)
            next[row.key] = row;
        }
        return next;
      }),
    [],
  );
  const reload = useCallback(async () => {
    const fetchId = ++lastFetch.current;
    try {
      const res = await fetch("/api/career", { cache: "no-store" });
      if (fetchId !== lastFetch.current) return;
      if (res.status === 401) {
        account.current = "";
        setLoaded(false);
        setStatus("auth");
        setRecords({});
        return;
      }
      if (!res.ok) throw Error();
      const result = (await res.json()) as { owner: string; entries: Entry[] };
      if (fetchId !== lastFetch.current) return;
      if (account.current !== result.owner) {
        setRecords({});
        account.current = result.owner;
      }
      merge(result.entries);
      setLoaded(true);
      setStatus("ready");
    } catch {
      if (fetchId === lastFetch.current) setStatus("error");
    }
  }, [merge]);
  useEffect(() => {
    const update = () => {
      setTab(selectedTab());
    };
    const refresh = () => {
      if (document.visibilityState === "visible") {
        setToday(todayIST());
        void reload();
      }
    };
    const firstLoad = window.setTimeout(() => {
      update();
      void reload();
    }, 0);
    window.addEventListener("hashchange", update);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, 30000);
    return () => {
      clearTimeout(firstLoad);
      clearInterval(timer);
      window.removeEventListener("hashchange", update);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload]);
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSessionBusy(true);
    setProblem("");
    try {
      const response = await fetch("/api/career", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passphrase }),
      });
      if (!response.ok)
        throw new Error(
          response.status === 401
            ? "That passphrase did not match."
            : "Sign-in is unavailable. Try again.",
        );
      setPassphrase("");
      await reload();
    } catch (error) {
      setProblem(
        error instanceof Error
          ? error.message
          : "Sign-in is unavailable. Try again.",
      );
    } finally {
      setSessionBusy(false);
    }
  }

  async function signOut() {
    setSessionBusy(true);
    setProblem("");
    try {
      const response = await fetch("/api/career", { method: "DELETE" });
      if (!response.ok) throw new Error();
      setNotice("");
      await reload();
    } catch {
      setProblem("Couldn’t sign out. Try again.");
    } finally {
      setSessionBusy(false);
    }
  }
  const previousWeek = useRef(thisWeek);
  useEffect(() => {
    const previous = previousWeek.current;
    if (previous !== thisWeek) {
      setWeek((w) => (w === previous ? thisWeek : w));
      setReviewWeek((w) => (w === addDays(previous, -7) ? lastWeek : w));
      previousWeek.current = thisWeek;
    }
  }, [thisWeek, lastWeek]);
  const save: Save = async (key, value, version) => {
    if (lock.current || status !== "ready") return false;
    lock.current = true;
    setBusy(true);
    setProblem("");
    setNotice("");
    try {
      const res = await fetch("/api/career", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value, version }),
      });
      if (res.status === 409) {
        await reload();
        throw Error(
          "A newer edit is saved on another device. Reopen this editor to use the latest value.",
        );
      }
      if (res.status === 401) {
        setLoaded(false);
        setRecords({});
        setStatus("auth");
        throw Error("Sign in again to save.");
      }
      if (!res.ok)
        throw Error(
          "Couldn’t save this edit. Check the values and connection, then retry.",
        );
      merge([await res.json()]);
      setNotice("Saved to your account.");
      return true;
    } catch (error) {
      setProblem(
        error instanceof Error ? error.message : "Couldn’t save. Try again.",
      );
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const plan = (records.plan?.value ?? defaultPlan) as Plan,
    points = history(records),
    latest = points[points.length - 1],
    planned = pace(plan, today);
  const nextRank = ranks.find(([v]) => v > latest.rating),
    ratingGap = latest.rating - planned;
  const blocked = busy || status !== "ready",
    complete = total(records, week);
  const switchTab = (id: Tab) => {
    window.location.hash = id;
    setTab(id);
    setEditRating(false);
    setProblem("");
    setNotice("");
  };
  function checklist(w: string, readOnly = false) {
    return pillars.map((group, g) => {
      const Icon = icons[g];
      return (
        <div className="group" key={group.name}>
          <h3>
            <Icon size={18} />
            {group.name}
          </h3>
          {group.tasks.map((label, i) => {
            const key = "task/" + w + "/" + (g * 3 + i),
              checked = records[key]?.value === true;
            return (
              <label
                className={"checkrow" + (checked ? " done" : "")}
                key={key}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={readOnly || blocked}
                  onChange={() =>
                    save(key, !checked, records[key]?.version ?? 0)
                  }
                />
                <span>{label}</span>
              </label>
            );
          })}
        </div>
      );
    });
  }
  return (
    <div className="shell">
      <aside className="rail">
        <div className="brand">
          <span className="brand-mark">O</span>
          <div>
            <strong>Om Deshmukh</strong>
            <small>Career workspace</small>
          </div>
        </div>
        <nav aria-label="Dashboard">
          {tabs.map(({ id, name, icon: Icon }) => (
            <a
              key={id}
              href={"#" + id}
              onClick={() => switchTab(id)}
              aria-current={tab === id ? "page" : undefined}
            >
              <Icon size={18} />
              {name}
            </a>
          ))}
        </nav>
        <div className="rail-foot">
          <span>Plan period</span>
          <strong>
            Dec 2026 —{" "}
            {new Date(plan.deadline + "T12:00Z").toLocaleDateString("en-GB", {
              month: "short",
              year: "numeric",
              timeZone: "UTC",
            })}
          </strong>
        </div>
      </aside>
      <main>
        <header className="page-head">
          <div>
            <div className="kicker">Om’s workspace</div>
            <h1>{headings[tab]}</h1>
          </div>
          <div className="head-actions">
            <span className="date">
              <CalendarDays size={16} />
              {shortDate(today)} {today.slice(0, 4)}
            </span>
            {loaded && (
              <button disabled={busy || sessionBusy} onClick={signOut}>
                Sign out
              </button>
            )}
          </div>
        </header>
        <div className="status" role="status" aria-live="polite">
          {problem ||
            (status === "loading"
              ? "Loading saved progress…"
              : status === "error"
                ? "Cloud sync unavailable. Your last saved edits are retained."
                : busy
                  ? "Saving…"
                  : notice)}
        </div>
        {status === "auth" && (
          <form className="panel form sign-in" onSubmit={signIn}>
            <h2>Open your tracker</h2>
            <label>
              Dashboard passphrase
              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength={512}
                value={passphrase}
                onChange={(event) => setPassphrase(event.target.value)}
              />
            </label>
            <button className="primary" disabled={sessionBusy}>
              {sessionBusy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}
        {status === "error" && (
          <button onClick={reload}>Retry connection</button>
        )}
        {loaded && tab === "overview" && (
          <>
            <div className="metrics">
              <article className="metric feature">
                <div>
                  <Code2 size={19} />
                  Codeforces rating
                </div>
                <strong>{latest.rating}</strong>
                <small>
                  {rank(latest.rating)} ·{" "}
                  {latest.date === start
                    ? "Starting rating"
                    : "Recorded " + shortDate(latest.date)}
                </small>
              </article>
              <article className="metric">
                <div>
                  <Flag size={18} />
                  Stretch target
                </div>
                <strong>{plan.target}</strong>
                <small>
                  {rank(plan.target)} · {shortDate(plan.deadline)}{" "}
                  {plan.deadline.slice(0, 4)}
                </small>
              </article>
              <article className="metric">
                <div>
                  <ListChecks size={19} />
                  This week
                </div>
                <strong>
                  {total(records, thisWeek)}
                  <em> / 9</em>
                </strong>
                <small>Weekly achievements</small>
              </article>
            </div>
            <section className="panel">
              <div className="card-head">
                <div>
                  <div className="kicker">Codeforces</div>
                  <h2>Rating progress</h2>
                </div>
                <button
                  className="primary"
                  onClick={() => setEditRating(!editRating)}
                >
                  {editRating ? "Close editor" : "Update rating"}
                </button>
              </div>
              {editRating && (
                <RatingForm
                  today={today}
                  current={latest.rating}
                  records={records}
                  save={save}
                  busy={blocked}
                  close={() => setEditRating(false)}
                />
              )}
              <div className="legend">
                <span>
                  <i />
                  Recorded
                </span>
                <span>
                  <i className="dash" />
                  Target pace
                </span>
              </div>
              <RatingTrend points={points} plan={plan} />
              <div className="chart-foot">
                <span>
                  Today’s target pace <strong>{planned}</strong>
                </span>
                <span>
                  Latest rating{" "}
                  <strong>
                    {ratingGap === 0
                      ? "on pace"
                      : Math.abs(ratingGap) +
                        " points " +
                        (ratingGap > 0 ? "ahead" : "behind")}
                  </strong>
                </span>
              </div>
            </section>
            <div className="lower">
              <section className="panel">
                <div className="card-head wrap">
                  <div>
                    <div className="kicker">Weekly execution</div>
                    <h2>Achievements</h2>
                  </div>
                  <WeekPicker
                    week={week}
                    setWeek={setWeek}
                    min={minWeek}
                    max={thisWeek}
                  />
                </div>
                <div className="progress-wrap">
                  <progress max="9" value={complete} />
                  <span>{complete}/9</span>
                </div>
                {checklist(week)}
              </section>
              <div className="stack">
                <WeekHistory
                  records={records}
                  thisWeek={thisWeek}
                  select={(w) => setWeek(w)}
                />
                <section className="panel">
                  <div className="kicker">Codeforces</div>
                  <h2>Rating ladder</h2>
                  <ol className="ladder">
                    {ranks
                      .slice(
                        0,
                        Math.max(
                          6,
                          ranks.findIndex(
                            ([, name]) => name === rank(latest.rating),
                          ) + 1,
                        ),
                      )
                      .map(([v, name]) => (
                        <li
                          className={
                            name === rank(latest.rating) ? "active" : ""
                          }
                          key={name}
                        >
                          <span className="node">
                            {name === rank(latest.rating) ? (
                              <Check size={11} />
                            ) : null}
                          </span>
                          <span>{name}</span>
                          <small>{v}+</small>
                        </li>
                      ))}
                  </ol>
                  {nextRank && (
                    <p className="muted">
                      {nextRank[0] - latest.rating} points to {nextRank[1]}
                    </p>
                  )}
                </section>
                <section className="panel">
                  <div className="kicker">Plan checkpoint</div>
                  <h2>
                    {shortDate(plan.checkpoint)} {plan.checkpoint.slice(0, 4)}
                  </h2>
                  <button
                    className="text-btn"
                    onClick={() => switchTab("review")}
                  >
                    Open Monday reviews <ChevronRight size={15} />
                  </button>
                </section>
              </div>
            </div>
          </>
        )}
        {loaded && tab === "review" && (
          <>
            <div className="subhead">
              <p>
                Review the week that ended on Sunday. Save what worked and one
                change for next week.
              </p>
              {lastWeek >= minWeek && (
                <WeekPicker
                  week={reviewWeek}
                  setWeek={setReviewWeek}
                  min={minWeek}
                  max={lastWeek}
                />
              )}
            </div>
            {lastWeek < minWeek ? (
              <p>
                Your first Monday review opens {shortDate(addDays(minWeek, 7))}.
              </p>
            ) : (
              <div className="review-grid">
                <section className="panel">
                  <div className="kicker">Week of {shortDate(reviewWeek)}</div>
                  <h2>{total(records, reviewWeek)} of 9 completed</h2>
                  {checklist(reviewWeek, true)}
                  <p className="muted">
                    Review date · {shortDate(addDays(reviewWeek, 7))}
                  </p>
                </section>
                <ReviewForm
                  key={reviewWeek}
                  week={reviewWeek}
                  records={records}
                  save={save}
                  busy={blocked}
                />
              </div>
            )}
          </>
        )}
        {loaded && tab === "plan" && (
          <>
            <p className="intro">
              Adjust your rating goal, checkpoint and focus for each pillar.
            </p>
            <MonthlyPlan
              today={today}
              records={records}
              save={save}
              busy={blocked}
            />
            <PlanForm records={records} save={save} busy={blocked} />
            <section className="panel">
              <div className="kicker">Starting point</div>
              <h2>
                {baseline} · {shortDate(start)} 2026
              </h2>
              <p className="muted">
                The dashed line connects your starting rating to your stretch
                target at a steady pace. Recorded points come from the ratings
                you save.
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

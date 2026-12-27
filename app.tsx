import {cloudReview} from "./cloud.js";
import Review from "./Review";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { match, type Entry, type Slot } from "./match";
import { times } from "./intelligence";
import Studio from "./Studio";
const initial = {
  rows: [
    { name: "Anika", skill: "Set the trigger", times: times.slice(0, 2) },
    { name: "Bala", skill: "Measure frequency", times: [times[0]] },
    { name: "Dev", skill: "Read peak voltage", times: [times[2]] },
  ],
  slots: [
    { scope: "Scope 01", time: times[0], off: false },
    { scope: "Scope 01", time: times[1], off: false },
    { scope: "Scope 02", time: times[2], off: true },
  ],
};
type Data = { rows: Entry[]; slots: Slot[] };
const label = (s: Slot) => s.scope + " · " + s.time;
function App({ db, start }: { db?: IDBDatabase; start: Data }) {
  const [data, set] = useState(start),
    [mode, open] = useState(""),
    [status, msg] = useState(db ? "Local storage ready" : "Session only");
  const { rows, slots } = data,
    plan = match(rows, slots),
    n = plan.filter(Boolean).length,
    v = rows.filter((r) => r.done).length;
  const [undo, remember] = useState<Data | null>(null);
  function save(rows: Entry[], slots: Slot[]) {
    remember(data);
    const next = { rows, slots };
    set(next);
    open("");
    if (db) {
      const t = db.transaction("lab", "readwrite");
      t.objectStore("lab").put(next, 1);
      t.oncomplete = () => msg("Saved on this device");
      t.onabort = () => msg("Save failed");
    }
  }
  const container=React.useRef<HTMLDivElement>(null)
  const active=React.useRef<any>(null)
  active.current={data,save,n,v}
  React.useEffect(()=>cloudReview(container.current,"LabEquity",()=>active.current.data,(next:any)=>{
    const text=(s:any)=>typeof s==="string" && s.length>0 && s.length<=200
    if(!Array.isArray(next.rows)||!Array.isArray(next.slots)||next.rows.length>300||next.slots.length>300||
      next.rows.some((r:any)=>!text(r.name)||!text(r.skill)||!Array.isArray(r.times)||r.times.some((t:string)=>!times.includes(t))||(r.done!==undefined&&!text(r.done)))||
      next.slots.some((s:any)=>!text(s.scope)||!times.includes(s.time)||typeof s.off!=="boolean"))throw Error()
    active.current.save(next.rows,next.slots)
  },()=>{const {data,n,v}=active.current;return data.rows.length+" requests, "+n+" scheduled, "+v+" verified, "+data.slots.filter((s:any)=>s.off).length+" offline slots."},"Draft a lab handover"),[])
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      name = String(f.get("name")).trim(),
      skill = String(f.get("skill")).trim(),
      ts = f.getAll("time").map(String);
    if (!name || !ts.length) return alert("Enter a name and select a time.");
    if (mode === "student") {
      if (
        !skill ||
        rows.some((r) => r.name.toLowerCase() === name.toLowerCase())
      )
        return alert("Enter a skill and use a unique student ID.");
      save([...rows, { name, skill, times: ts }], slots);
    } else {
      if (
        slots.some(
          (s) =>
            s.scope.toLowerCase() === name.toLowerCase() && ts.includes(s.time),
        )
      )
        return alert("That scope already has a slot at this time.");
      save(rows, [
        ...slots,
        ...ts.map((time) => ({
          scope:
            slots.find((s) => s.scope.toLowerCase() === name.toLowerCase())
              ?.scope ?? name,
          time,
          off:
            slots.find((s) => s.scope.toLowerCase() === name.toLowerCase())
              ?.off ?? false,
        })),
      ]);
    }
  }
  return (
    <main>
      <header>
        <strong>
          <i>∿</i>LabEquity
        </strong>
        <div className="tools">
          <small>TWO-DAY LAB · {status}</small>
          <button
            disabled={!undo}
            onClick={() => {
              if (undo) {
                save(undo.rows, undo.slots);
                remember(null);
              }
            }}
          >
            Undo last change
          </button>
          <button
            onClick={() => {
              if (
                confirm(
                  "Load the three-student demo? You can undo this change.",
                )
              ) {
                save(initial.rows, initial.slots);
                window.scrollTo(0, 0);
              }
            }}
          >
            Restart demo
          </button>
        </div>
      </header>
      <Review
        rows={rows}
        slots={slots}
        plan={plan}
        toggle={(name) =>
          save(
            rows,
            slots.map((s) => (s.scope === name ? { ...s, off: !s.off } : s)),
          )
        }
      />
      <Studio rows={rows} slots={slots} save={save} />
      <aside className="counts">
        <section>
          {[
            [rows.length, "Students"],
            [n, "Scheduled"],
            [rows.length - v - n, "Waiting"],
            [v, "Verified"],
          ].map(([k, s]) => (
            <span key={s}>
              <b>{k}</b>
              {s}
            </span>
          ))}
        </section>
      </aside>
      <div className="grid">
        <section className="panel">
          <header>
            <h2>Practice queue</h2>
            <button className="go" onClick={() => open("student")}>
              + Missed turn
            </button>
          </header>
          {!rows.length && <p>Add a student and their available times.</p>}
          {rows.map((r, i) => {
            const s = plan[i];
            return (
              <article key={r.name}>
                <div>
                  <label>
                    <u style={{ textDecoration: "none", fontWeight: 700 }}>
                      {r.name}
                    </u>{" "}
                    · {r.skill}
                  </label>
                  <p>Available {r.times.join(" / ")}</p>
                  <em className={!r.done && !s ? "warn" : ""}>
                    {r.done
                      ? "Verified · " + r.done
                      : s
                        ? label(s)
                        : slots.some((a) => !a.off && r.times.includes(a.time))
                          ? "Waiting · compatible slots filled"
                          : "Waiting · no working scope at this time"}
                  </em>
                </div>
                <div>
                  {r.done ? (
                    <button
                      onClick={() =>
                        save(
                          rows.map((a) =>
                            a === r ? { ...a, done: undefined } : a,
                          ),
                          slots,
                        )
                      }
                    >
                      Undo
                    </button>
                  ) : (
                    <>
                      {s && (
                        <button
                          className="go"
                          onClick={() => {
                            if (
                              confirm(
                                "Did " +
                                  r.name +
                                  " demonstrate the skill on " +
                                  label(s) +
                                  "?",
                              )
                            )
                              save(
                                rows.map((a) =>
                                  a === r ? { ...a, done: label(s) } : a,
                                ),
                                slots,
                              );
                          }}
                        >
                          Verify
                        </button>
                      )}{" "}
                      <button
                        onClick={() => {
                          if (confirm("Remove this request?"))
                            save(
                              rows.filter((a) => a !== r),
                              slots,
                            );
                        }}
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </section>
        <section className="panel">
          <header>
            <h2>Equipment</h2>
            <button onClick={() => open("slot")}>+ Slot</button>
          </header>
          {Array.from(new Set(slots.map((s) => s.scope))).map((scope) => {
            const group = slots.filter((s) => s.scope === scope),
              off = group[0].off;
            return (
              <article key={scope}>
                <div>
                  <label>{scope}</label>
                  <em className={off ? "warn" : ""}>
                    {off ? "Offline" : "Working"}
                  </em>
                </div>
                <button
                  onClick={() =>
                    save(
                      rows,
                      slots.map((s) =>
                        s.scope === scope ? { ...s, off: !off } : s,
                      ),
                    )
                  }
                >
                  {off ? "Restore" : "Report fault"}
                </button>
                {group.map((s) => (
                  <section style={{ width: "100%" }} key={s.time}>
                    {s.time}{" "}
                    {rows.some((r) => r.done === label(s)) ? (
                      "Completed"
                    ) : (
                      <button
                        onClick={() =>
                          save(
                            rows,
                            slots.filter((a) => a !== s),
                          )
                        }
                      >
                        Cancel slot
                      </button>
                    )}
                  </section>
                ))}
              </article>
            );
          })}
          <p>
            Changes automatically reassign unverified turns. Each slot lasts one
            hour.
          </p>
        </section>
      </div>
      <div ref={container}/>
      <footer>
        <p>One skill per student across two days. Use anonymous IDs.</p>
        <section>
          <button
            onClick={() =>
              confirm("Replace current records with sample data?") &&
              save(initial.rows, initial.slots)
            }
          >
            Load demo
          </button>
          <button
            onClick={() =>
              confirm("Clear all students and equipment?") && save([], [])
            }
          >
            New session
          </button>
        </section>
      </footer>
      {mode && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => open("")}
        >
          <form onSubmit={submit}>
            <h2>
              {mode === "student"
                ? "Record a missed turn"
                : "Add scope availability"}
            </h2>
            <input
              required
              name="name"
              aria-label={mode === "student" ? "Student ID" : "Scope ID"}
              maxLength={30}
              placeholder={mode === "student" ? "Student ID" : "Scope ID"}
            />
            {mode === "student" && (
              <input
                name="skill"
                aria-label="Skill to practise"
                required
                maxLength={48}
                placeholder="Skill to practise"
              />
            )}
            Select hours. Unmarked times are on day 1.
            {times.map((t) => (
              <label key={t}>
                <input type="checkbox" name="time" value={t} /> {t}
              </label>
            ))}
            <section>
              <button type="button" onClick={() => open("")}>
                Cancel
              </button>
              <button className="go">Save</button>
            </section>
          </form>
        </dialog>
      )}
    </main>
  );
}
const root = createRoot(document.getElementById("root")!);
const fallback = () => root.render(<App start={initial} />);
try {
  const req = indexedDB.open("lab-equity-demo", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("lab");
  req.onerror = fallback;
  req.onsuccess = () => {
    const db = req.result,
      r = db.transaction("lab").objectStore("lab").get(1);
    r.onerror = fallback;
    r.onsuccess = () =>
      root.render(<App db={db} start={r.result ?? initial} />);
  };
} catch {
  fallback();
}

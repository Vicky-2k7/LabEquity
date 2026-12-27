import React, { useState } from "react";
import { firstCome, type Entry, type Slot } from "./match";
export default function Review({
  rows,
  slots,
  plan,
  toggle,
}: {
  rows: Entry[];
  slots: Slot[];
  plan: (Slot | undefined)[];
  toggle: (name: string) => void;
}) {
  const [help, H] = useState(false);
  const before = firstCome(rows, slots),
    done = rows.filter((r) => r.done).length;
  const score = (a: (Slot | undefined)[]) => a.filter(Boolean).length + done;
  const gain = score(plan) - score(before);
  const waiting = rows.find((r, i) => !r.done && !plan[i]);
  const failed =
    slots.find((s) => s.off && waiting?.times.includes(s.time)) ||
    slots.find((s) => s.off);
  const recovered = rows.findIndex((r, i) => !r.done && !before[i] && plan[i]);
  const moved = rows.findIndex(
    (r, i) =>
      !r.done &&
      before[i]?.time === plan[recovered]?.time &&
      plan[i] &&
      plan[i].time !== before[i]?.time,
  );
  const lab = slots.find((s) => s.scope === "Scope 02") || slots[0];
  const action = failed || lab;
  const [day,setDay]=useState("");
  function calendar(){
    const stamp=(date:Date)=>date.toISOString().slice(0,19).replace(/[-:]/g,"")+"Z";
    const escape=(s:string)=>s.replace(/\\/g,"\\\\").replace(/[\r\n]/g," ").replace(/[;,]/g,"\\$&");
    const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//LabEquity//Practice//EN"];
    plan.forEach((slot,i)=>{
      if(!slot||rows[i].done)return;
      const start=new Date(day+"T"+slot.time.slice(-5)+":00+05:30");
      if(slot.time.startsWith("Day 2"))start.setUTCDate(start.getUTCDate()+1);
      lines.push("BEGIN:VEVENT","UID:"+crypto.randomUUID()+"@labequity","DTSTAMP:"+stamp(new Date()),"DTSTART:"+stamp(start),"DTEND:"+stamp(new Date(+start+3600000)),"SUMMARY:"+escape(slot.scope+" / "+rows[i].skill),"END:VEVENT");
    });
    lines.push("END:VCALENDAR","");
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/calendar"}));
    link.download="lab-hours.ics";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  function exportData() {
    const url = URL.createObjectURL(
      new Blob(
        [
          [
            "LabEquity | Instructor record",
            ...rows.map((r, i) =>
              [
                r.name,
                r.skill,
                r.done
                  ? "Observed " + r.done
                  : plan[i]
                    ? "Scheduled " + plan[i].scope + " " + plan[i].time
                    : "Waiting",
              ].join(" | "),
            ),
          ].join("\n"),
        ],
        { type: "text/plain" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "lab-session.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }
  return (
    <>
      <aside className="pitch">
        <div>
          <small>ELECTRONICS LAB / SKILL RECOVERY</small>
          <h1>Who missed their turn?</h1>
          <p>
            A group can submit its experiment even if one student never touched
            the oscilloscope. LabEquity finds a spare hour for each missed skill
            so instructors can verify the student’s attempt.
          </p>
          <p className="headlineGain" aria-live="polite">
            Covered turns · First come {score(before)}/{rows.length} → LabEquity{" "}
            {score(plan)}/{rows.length}
          </p>
          <div className="labButtons">
            <button
              onClick={() =>
                document.getElementById("studio")?.scrollIntoView()
              }
            >
              Analyze a report ↓
            </button>
            <button
              onClick={() => document.getElementById("board")?.scrollIntoView()}
            >
              Open practice queue ↓
            </button>
            <button onClick={() => H(!help)} aria-expanded={help}>
              {help ? "Hide explanation" : "How matching works"}
            </button>
          </div>
        </div>
        <div className="scopeScreen">
          <small>
            {action
              ? action.scope + "   /   " + (action.off ? "OFFLINE" : "WORKING")
              : "NO EQUIPMENT"}
          </small>
          <svg viewBox="0 0 300 58" aria-hidden="true">
            <path
              d={
                action && !action.off
                  ? Array.from(
                      { length: 301 },
                      (_, i) =>
                        (i ? "L" : "M") +
                        i +
                        " " +
                        (29 - 22 * Math.sin(i / 13)),
                    ).join(" ")
                  : "M0 29H300"
              }
              fill="none"
              stroke={action && !action.off ? "#83ffba" : "#ffb38d"}
              strokeWidth="2.5"
            />
          </svg>
          {action && (
            <button onClick={() => toggle(action.scope)}>
              {action.off ? "Restore " : "Simulate fault on "}
              {action.scope}
            </button>
          )}
        </div>
      </aside>
      {help && (
        <section className="panel teach">
          <h2>Can someone swap?</h2>
          <p>
            Each student connects to the working slots they can attend. If the
            slot is taken, the matcher searches for another time for its current
            holder. It follows the chain until it finds room or runs out of
            options. Observed attempts stay fixed.
          </p>
          <p>
            We maximize students scheduled for one skill each. An assigned hour
            counts as practice only after an instructor observes it.
          </p>
        </section>
      )}
      <div className="compare" aria-live="polite">
        {[before, plan].map((a, j) => (
          <section key={j} className={"panel " + (j ? "better" : "")}>
            <header>
              <div>
                <small>
                  {j ? "02   /   LABEQUITY" : "01   /   FIRST COME"}
                </small>
                <h2>
                  {j ? "Match by availability" : "Give out the first free hour"}
                </h2>
              </div>
              <strong>
                {score(a)} / {rows.length}
              </strong>
            </header>
            {rows.map((r, i) => (
              <div className="pair" key={r.name}>
                <div>
                  <strong>{r.name}</strong>
                  <p>
                    {r.done ? "Instructor confirmed" : r.times.join(" or ")}
                  </p>
                </div>
                <em className={!r.done && !a[i] ? "warn" : ""}>
                  {r.done
                    ? "Verified"
                    : a[i]
                      ? a[i]!.scope + " · " + a[i]!.time
                      : "Waiting"}
                </em>
              </div>
            ))}
            {!rows.length && <p>Add a missed turn below.</p>}
          </section>
        ))}
      </div>
      <div className="insight">
        <div>
          <strong>
            {gain > 0
              ? gain +
                " extra " +
                (gain === 1 ? "student gets" : "students get") +
                " a slot with the same equipment"
              : waiting
                ? "No additional match available"
                : rows.length
                  ? "Everyone has a turn or a verified attempt"
                  : "Start with a missed skill"}
          </strong>
          <p>
            {moved >= 0 && recovered >= 0
              ? rows[moved].name +
                " can move to " +
                plan[moved].time +
                ", freeing " +
                plan[recovered].time +
                " for " +
                rows[recovered].name +
                ". "
              : ""}
            {waiting
              ? waiting.name +
                " still needs " +
                waiting.skill.toLowerCase() +
                ". " +
                (failed && waiting.times.includes(failed.time)
                  ? "Restore " +
                    failed.scope +
                    " to reopen " +
                    failed.time +
                    "."
                  : "Add a working slot at " + waiting.times.join(" or ") + ".")
              : "Use Verify only after watching the attempt."}
          </p>
        </div>
        <button onClick={exportData} disabled={!rows.length}>
          Export record ↓
        </button>
      </div>
      <div id="board">
        <h2>Instructor workspace</h2>
        <label>First lab date (IST) <input type="date" value={day} onChange={e=>setDay(e.target.value)} /></label>
        <button onClick={calendar} disabled={!day||!plan.some(Boolean)}>Export schedule (.ics)</button>
        <small> Scheduled turns only. Student names omitted.</small>
        <p>
          Log a skill, test a swap or inspect unused equipment. Both schedules
          update immediately. The comparison includes verified turns in both
          totals.
        </p>
      </div>
    </>
  );
}

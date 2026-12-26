import React, { useState } from "react";
import { match, firstCome, type Entry, type Slot } from "./match";
import { parse, infer, recommendations, times } from "./intelligence";
type Props = {
  rows: Entry[];
  slots: Slot[];
  save: (r: Entry[], s: Slot[]) => void;
};
const slot = (s?: Slot) => (s ? s.scope + " · " + s.time : "Waiting");
const pages = ["Report a missed skill", "Why this slot?", "Lab analytics"];
export default function Studio({ rows, slots, save }: Props) {
  const [busy, B] = useState(false);
  const [view, V] = useState(0),
    [q, Q] = useState(
      "I missed the voltage measurement. I can come at 3 pm or 4 pm.",
    ),
    [name, N] = useState(""),
    [draft, D] = useState<ReturnType<typeof parse> | null>(null),
    [message, M] = useState(""),
    [selected, S] = useState(""),
    [lang, L] = useState(0);
  const plan = match(rows, slots),
    before = firstCome(rows, slots),
    active = rows.findIndex((r) => r.name === selected),
    idx = Math.max(0, active),
    student = rows[idx];
  const next = draft
    ? [
        ...rows,
        { name: name.trim(), skill: draft.skill, times: draft.available },
      ]
    : rows;
  const preview = match(next, slots);
  const working = slots.filter(
    (s) => !s.off && !rows.some((r) => r.done === slot(s)),
  );
  const choices = view === 2 ? recommendations(rows, slots) : [];
  const wait = rows.filter((r, i) => !r.done && !plan[i]);
  const first = before.filter(Boolean).length;
  const speech =
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition;
  function text(t: string) {
    Q(t);
    D(null);
    M("");
  }
  function voice() {
    try {
      const v = new speech();
      v.lang = ["en-IN", "hi-IN", "te-IN"][lang];
      v.onresult = (e: any) => text(e.results[0][0].transcript);
      v.onerror = () => M("Voice unavailable. Type the report instead.");
      v.start();
    } catch {
      M("Voice unavailable. Type the report instead.");
    }
  }
  return (
    <div className="studio" id="studio">
      <nav aria-label="Recovery tools">
        {pages.map((t, i) => (
          <button
            key={i}
            aria-pressed={view === i}
            onClick={() => {
              V(i);
              M("");
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      <div className="studioBody">
        {view === 0 && (
          <>
            <div className="titleline">
              <h2>What didn’t you get to practise?</h2>
              <select
                aria-label="Intake language"
                value={lang}
                onChange={(e) => L(+e.target.value)}
              >
                <option value="0">English</option>
                <option value="1">हिन्दी</option>
                <option value="2">తెలుగు</option>
              </select>
            </div>
            <p>
              {
                [
                  "Use an anonymous ID. Describe the skill and list available start times from 2 to 5 pm. Add “Day 2” for tomorrow.",
                  "कौशल और उपलब्ध समय लिखें। उदाहरण: वोल्टेज 3 pm",
                  "నైపుణ్యం, సమయం రాయండి. ఉదాహరణ: వోల్టేజ్ 3 pm",
                ][lang]
              }
            </p>
            <form
              className="intake"
              onSubmit={async (e) => {
                e.preventDefault();
                if (busy) return;
                B(true);
                M("Checking the skill and times…");
                const d = await Promise.race([
                  infer(q),
                  new Promise<ReturnType<typeof parse> & { method: string }>(
                    (resolve) =>
                      setTimeout(
                        () =>
                          resolve({
                            ...parse(q),
                            method: "Local text classifier",
                          }),
                        4000,
                      ),
                  ),
                ]);
                B(false);
                D(d);
                M(
                  d.skill
                    ? d.method +
                        (d.method.startsWith("Local")
                          ? " matched " + d.terms.join(", ")
                          : " suggested a skill") +
                        ". Confirm the skill and times before saving."
                    : "No clear skill match. Enter the skill manually.",
                );
              }}
            >
              <input
                aria-label="Anonymous student ID"
                placeholder="Student ID"
                maxLength={30}
                value={name}
                onChange={(e) => N(e.target.value)}
              />
              <input
                required
                readOnly={busy}
                aria-label="Missed practice report"
                value={q}
                maxLength={300}
                onChange={(e) => text(e.target.value)}
              />
              <button className="go" disabled={busy || !q.trim()}>
                Analyze report →
              </button>
            </form>
            {speech && !busy && (
              <button onClick={voice}>
                Dictate · browser may send audio online
              </button>
            )}
            <p role="status">{message}</p>
            {draft && (
              <div className="proposal">
                <label>
                  Skill{" "}
                  <input
                    aria-label="Suggested skill"
                    maxLength={48}
                    value={draft.skill}
                    onChange={(e) => D({ ...draft, skill: e.target.value })}
                  />
                </label>
                <div className="checks">
                  {times.map((t) => (
                    <label key={t}>
                      <input
                        type="checkbox"
                        checked={draft.available.includes(t)}
                        onChange={(e) =>
                          D({
                            ...draft,
                            available: e.target.checked
                              ? [...draft.available, t]
                              : draft.available.filter((x) => x !== t),
                          })
                        }
                      />
                      {t}
                    </label>
                  ))}
                </div>
                {draft.available.length > 0 ? (
                  <>
                    <p>
                      <b>Proposed turn</b> {slot(preview.at(-1))}
                    </p>
                    {rows.map(
                      (r, i) =>
                        !r.done &&
                        plan[i] !== preview[i] && (
                          <p key={i}>
                            {r.name} moves from {slot(plan[i])} to{" "}
                            {slot(preview[i])}
                          </p>
                        ),
                    )}
                  </>
                ) : (
                  <p>Select at least one available hour.</p>
                )}
                <button
                  className="go"
                  onClick={() => {
                    if (
                      !name.trim() ||
                      !draft.skill.trim() ||
                      !draft.available.length ||
                      rows.some(
                        (r) =>
                          r.name.toLowerCase() === name.trim().toLowerCase(),
                      )
                    )
                      return M(
                        "Enter a unique ID, skill and at least one start time.",
                      );
                    save(next, slots);
                    S(name.trim());
                    N("");
                    D(null);
                    Q("");
                    V(1);
                    M("Added. The instructor must verify the attempt.");
                  }}
                >
                  Confirm missed turn
                </button>
              </div>
            )}
            <p className="caption">
              Offline classifier for trigger, frequency and voltage. Unclear
              reports can use an installed on-device model. You approve every
              change.
            </p>
          </>
        )}
        {view === 1 && (
          <>
            <h2>Follow a student’s options</h2>
            <p role="status">{message}</p>
            {student ? (
              <>
                <div className="checks">
                  {rows.map((r, i) => (
                    <button
                      key={i}
                      aria-pressed={idx === i}
                      onClick={() => S(r.name)}
                    >
                      {r.name}
                    </button>
                  ))}
                </div>
                <p>
                  <strong>{student.skill}</strong> ·{" "}
                  {student.done
                    ? "Verified at " + student.done
                    : "First come: " +
                      slot(before[idx]) +
                      " → LabEquity: " +
                      slot(plan[idx])}
                </p>
                {!student.done &&
                  student.times.map((t) => (
                    <div className="edge" key={t}>
                      <b>{t}</b>
                      <span aria-hidden="true">→</span>
                      <div>
                        {slots
                          .filter((s) => s.time === t)
                          .map((s, j) => {
                            const holder = rows.find(
                              (r, i) => r.done === slot(s) || plan[i] === s,
                            );
                            return (
                              <p key={j}>
                                {s.scope} ·{" "}
                                {holder?.done
                                  ? "Already verified"
                                  : s.off
                                    ? "Offline"
                                    : holder === student
                                      ? "Your match"
                                      : holder
                                        ? "Assigned to " + holder.name
                                        : "Open"}
                              </p>
                            );
                          })}
                        {!slots.some((s) => s.time === t) &&
                          "No equipment offered"}
                      </div>
                    </div>
                  ))}
                {!student.done && (
                  <>
                    <p>
                      Change availability to test a missed hour. The queue
                      recalculates on each change.
                    </p>
                    <div className="checks">
                      {times.map((t) => (
                        <button
                          key={t}
                          aria-pressed={student.times.includes(t)}
                          disabled={
                            student.times.length === 1 &&
                            student.times.includes(t)
                          }
                          onClick={() =>
                            save(
                              rows.map((r) =>
                                r === student
                                  ? {
                                      ...r,
                                      times: r.times.includes(t)
                                        ? r.times.filter((x) => x !== t)
                                        : [...r.times, t],
                                    }
                                  : r,
                              ),
                              slots,
                            )
                          }
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <p>No students yet. Log a missed skill first.</p>
            )}
          </>
        )}
        {view === 2 && (
          <>
            <h2>Where would one more hour help?</h2>
            <p>
              Based on this session only. Completed attempts stay fixed in every
              comparison.
            </p>
            <div className="diagnosis">
              {[
                [wait.length, "Unassigned"],
                [
                  plan.filter(Boolean).length - first,
                  "Extra students scheduled",
                ],
                [
                  working.length - plan.filter(Boolean).length,
                  "Unused working slots",
                ],
                [slots.filter((s) => s.off).length, "Offline slots"],
              ].map(([v, l]) => (
                <div key={l}>
                  <b>{v}</b>
                  {l}
                </div>
              ))}
            </div>
            {choices.length > 0 ? (
              <>
                <p>
                  We tried each possible repair and each available hour on
                  working scopes. These changes individually reduce the queue.
                </p>
                {choices.slice(0, 4).map((c, i) => (
                  <div key={i} className="edge">
                    <span>{c.title}</span>
                    <em>+{c.gain} scheduled</em>
                    <button onClick={() => save(rows, c.slots)}>Apply</button>
                  </div>
                ))}
              </>
            ) : (
              <p>
                {wait.length
                  ? "No single repair or extension on existing equipment can help. Add another scope."
                  : "No additional capacity needed."}
              </p>
            )}
            <h3>Practice by skill</h3>
            {[...new Set(rows.map((r) => r.skill))].map((skill) => {
              const group = rows.filter((r) => r.skill === skill),
                observed = group.filter((r) => r.done).length;
              return (
                <div className="edge" key={skill}>
                  <span>{skill}</span>
                  <progress value={observed} max={group.length} />
                  <span>
                    {observed}/{group.length} verified
                  </span>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

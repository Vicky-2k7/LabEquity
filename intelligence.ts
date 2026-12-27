import { match, type Entry, type Slot } from "./match.ts";
export const hours = ["14:00", "15:00", "16:00", "17:00"];
export const times = [...hours, ...hours.map((t) => "Day 2 · " + t)];
const topics = [
  [
    "Set the trigger",
    "trigger stable waveform stabilize wave unstable signal synchronise sync edge rising falling ट्रिगर ట్రిగ్గర్",
  ],
  [
    "Measure frequency",
    "frequency measure hertz hz period cycle cycles periodic timebase आवृत्ति ఫ్రీక్వెన్సీ",
  ],
  [
    "Read peak voltage",
    "read peak voltage amplitude volts waveform vpp maximum height वोल्टेज వోల్టేజ్",
  ],
];
const tokens = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .match(/[\p{L}\p{M}]+/gu) ?? [];
const docs = topics.map((t) => tokens(t[1])),
  vocabulary = new Set(docs.flat());
// Inverse document frequency gives shared words less influence.
const weight = (t: string) =>
  Math.log(4 / (1 + docs.filter((d) => d.includes(t)).length)) + 1;
export function parse(text: string) {
  const words = tokens(text).filter((t) => vocabulary.has(t));
  const rank = docs
    .map((doc, i) => ({
      i,
      score: words.reduce(
        (sum, t) => sum + (doc.includes(t) ? weight(t) ** 2 : 0),
        0,
      ),
      terms: [...new Set(words.filter((t) => doc.includes(t)))],
    }))
    .sort((a, b) => b.score - a.score);
  const skill = rank[0].score > rank[1].score ? topics[rank[0].i][0] : "";
  const second = /day\s*2|tomorrow/i.test(text);
  const parsed = [
    ...text.matchAll(/\b(1[4-7]|[2-5])(?::00)?\s*(pm)?\b/gi),
  ].filter(
    (m) =>
      !/((?:day|scope|group|bench|room|channel)\s*|:)$/i.test(text.slice(0, m.index)) &&
      !/^(:\d|\s*(?:volts?|mv|v|khz|hz|mhz|ms|seconds?|students?|hours?|minutes?)\b)/i.test(text.slice(m.index! + m[0].length)),
  );
  const numeric = parsed.map((m) => (+m[1] < 12 ? +m[1] + 12 : +m[1]));
  const range = /\d(?:[:.]00)?\s*(?:pm)?\s*(?:to|[-–])\s*\d/i.test(text);
  const uncertain =
    /\b(not|except|cannot|can't|unavailable|before|after|am)\b|day\s*1.*day\s*2/i.test(
      text,
    );
  const available = uncertain
    ? []
    : hours
        .filter((h) =>
          range && numeric.length === 2
            ? +h.slice(0, 2) >= numeric[0] && +h.slice(0, 2) < numeric[1]
            : numeric.includes(+h.slice(0, 2)),
        )
        .map((h) => (second ? "Day 2 · " + h : h));
  return { skill, available, terms: rank[0].terms };
}
export function recommendations(rows: Entry[], slots: Slot[]) {
  const current = match(rows, slots).filter(Boolean).length;
  const choices = [
    ...new Set(slots.filter((s) => s.off).map((s) => s.scope)),
  ].map((scope) => ({
    title: "Restore " + scope,
    slots: slots.map((s) => (s.scope === scope ? { ...s, off: false } : s)),
  }));
  const openTimes = [
    ...new Set(rows.filter((r) => !r.done).flatMap((r) => r.times)),
  ];
  for (const time of openTimes)
    for (const scope of new Set(
      slots.filter((s) => !s.off).map((s) => s.scope),
    )) {
      if (slots.some((s) => s.time === time && s.scope === scope)) continue;
      choices.push({
        title: "Add " + scope + " at " + time,
        slots: [...slots, { scope, time, off: false }],
      });
    }
  return choices
    .map((c) => ({
      ...c,
      gain: match(rows, c.slots).filter(Boolean).length - current,
    }))
    .filter((c) => c.gain > 0)
    .sort((a, b) => b.gain - a.gain);
}

// Optional on-device disambiguation. Neither a generated hour nor a student ID
// can enter the matching engine through this path.
export async function infer(
  text: string,
  model = (globalThis as any).LanguageModel,
) {
  const base = parse(text);
  const fallback = { ...base, method: "Local text classifier" };
  if (!model || base.skill) return fallback;
  try {
    if ((await model.availability()) !== "available") return fallback;
    const session = await model.create();
    try {
      const response = await session.prompt(
        "Identify one oscilloscope practice skill. Return only the integer 0 for trigger setup, 1 for frequency measurement, 2 for voltage measurement or 3 if unclear. Student note: " +
          text,
      );
      if (/^[012]$/.test(response.trim()))
        return {
          ...base,
          skill: topics[Number(response.trim())][0],
          method: "On-device language model",
        };
    } finally {
      session.destroy();
    }
  } catch {}
  return fallback;
}

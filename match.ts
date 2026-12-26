export type Entry = {
  name: string;
  skill: string;
  times: string[];
  done?: string;
};
export type Slot = { time: string; scope: string; off: boolean };
export function match(rows: Entry[], slots: Slot[]) {
  const owner = slots.map(() => -1);
  function place(i: number, visited: Set<number>): boolean {
    return slots.some((s, j) => {
      if (
        s.off ||
        visited.has(j) ||
        !rows[i].times.includes(s.time) ||
        rows.some((r) => r.done === s.scope + " · " + s.time)
      )
        return false;
      visited.add(j);
      if (owner[j] === -1 || place(owner[j], visited)) {
        owner[j] = i;
        return true;
      }
      return false;
    });
  }
  rows.forEach((r, i) => {
    if (!r.done) place(i, new Set());
  });
  return rows.map((_, i) => slots[owner.indexOf(i)]);
}
// Earliest available slot in request order. Keep verified assignments fixed.
export function firstCome(rows: Entry[], slots: Slot[]) {
  const available = slots
    .filter(
      (s) => !s.off && !rows.some((r) => r.done === s.scope + " · " + s.time),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
  return rows.map((r) => {
    if (r.done) return undefined;
    const j = available.findIndex((s) => r.times.includes(s.time));
    return j < 0 ? undefined : available.splice(j, 1)[0];
  });
}

export type Entry = {
  name: string;
  skill: string;
  times: string[];
  done?: string;
};
export type Slot = { time: string; scope: string; off: boolean };
export function match(rows: Entry[], slots: Slot[]) {
  // Build eligibility once. The graph stays fixed while assignments move.
  const reserved = new Set(rows.map(r => r.done).filter(Boolean));
  const free = slots.map(s => !s.off && !reserved.has(s.scope + " · " + s.time));
  const edges = rows.map(r => {
    const times = new Set(r.times);
    return slots.flatMap((s, j) => free[j] && times.has(s.time) ? [j] : []);
  });
  const owner = slots.map(() => -1);
  function place(i: number, visited: Set<number>): boolean {
    return edges[i].some((j) => {
      if (visited.has(j)) return false;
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
  const result = rows.map((): Slot | undefined => undefined);
  owner.forEach((i, j) => { if (i >= 0) result[i] = slots[j]; });
  return result;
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

// Adapted from Harvest Hollow, MIT (c) 2026 Krasimir Kralev. See public/hollow/credits.txt
// Timer helpers (tech-architecture §2.4). Everything takes `now` (server epoch ms) as a parameter; nothing
// ticks and nothing reads a clock. Owned by the Rules lane; extend freely.

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** 0..1 progress of a one-shot process { startedAt|plantedAt, readyAt }. */
export function progress(o, now) {
  const start = o.startedAt ?? o.plantedAt;
  if (o.readyAt <= start) return 1;
  return clamp01((now - start) / (o.readyAt - start));
}

/** Ready when now + grace >= readyAt. The server passes READY_GRACE_MS, the client 0 (tech §4.3). */
export const isReady = (o, now, grace = 0) => now + grace >= o.readyAt;

/** Visual stage index into def.stages by progress (visual only, derived, never stored). */
export function stage(def, o, now) {
  const p = progress(o, now);
  if (p >= 1) return def.stages.length - 1;
  let s = 0;
  for (let i = 0; i < def.stages.length - 1; i++) if (p >= def.stages[i]) s = i;
  return s;
}


/**
 * Reading ghost: page geometry, activity tables and the scheduler.
 * The browser half of the script does not run when it is require()d.
 */
const G = require("../controller/reading-ghost.js");
const { SEG, PAGE_W, PAGE_H } = G;
const sheet = (o) => Object.assign({ dir: 1, q: 0, peel: 0, air: 0, curl: 2.6, twist: 0.25 }, o);
const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

test("a sheet starts and ends exactly on the resting pages, so nothing jumps", () => {
  [0, 0.5, 1].forEach((depth) => {
    G.sheetCurve(sheet({ q: 0 }), depth).forEach((p, i) => { expect(p.x).toBeCloseTo(G.REST[i].x, 6); expect(p.z).toBeCloseTo(G.REST[i].z, 6); });
    G.sheetCurve(sheet({ q: 1 }), depth).forEach((p, i) => { expect(p.x).toBeCloseTo(-G.REST[i].x, 6); expect(p.z).toBeCloseTo(G.REST[i].z, 6); });
    G.sheetCurve(sheet({ q: 0, dir: -1 }), depth).forEach((p, i) => expect(p.x).toBeCloseTo(-G.REST[i].x, 6));
  });
});

test.each([1, -1])("turning (dir %i): paper keeps its length, stays above the book and moves without jumps", (dir) => {
  let before = null;
  steps(200).forEach((q) => {
    const c = G.sheetCurve(sheet({ q, dir, peel: q < 0.2 ? q * 5 : Math.max(0, 1 - (q - 0.2) * 4) }), 0), tip = c[SEG];
    c.forEach((p) => expect(p.z).toBeGreaterThanOrEqual(-1e-9));
    expect(Math.hypot(tip.x, tip.z)).toBeLessThanOrEqual(PAGE_W * 1.12);
    if (before) expect(Math.hypot(tip.x - before.x, tip.z - before.z)).toBeLessThan(1.6);
    before = tip;
  });
});

test("the book shows its pages while reading and its cover when raised", () => {
  const face = (tilt) => { const P = G.projector({ x: 50, y: 80, tilt, rot: 0, scale: 1 }); const a = P(0, 0, 0), b = P(PAGE_W, 0, 0), c = P(PAGE_W, PAGE_H, 0); return Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); };
  expect(face(G.TILT)).toBe(-1);
  expect(face(G.TILT - 2.45)).toBe(1);
});

test("every keyframe track uses a real pose key, runs forward in time and returns to the reading pose", () => {
  Object.entries(G.ACT).forEach(([name, a]) => {
    Object.entries(a.keys || {}).forEach(([key, track]) => {
      expect(G.READING).toHaveProperty(key);
      track.forEach((k, i) => i && expect(k[0]).toBeGreaterThanOrEqual(track[i - 1][0]));
      expect([name, key, G.track(track, 0)]).toEqual([name, key, 0]);
      expect([name, key, G.track(track, a.dur)]).toEqual([name, key, 0]);
    });
    (a.on || []).forEach((e, i) => { expect(e[0]).toBeLessThan(a.dur); if (i) expect(e[0]).toBeGreaterThanOrEqual(a.on[i - 1][0]); });
  });
});

describe("scheduler", () => {
  /* an hour of reading with a seeded generator */
  const hour = (seed, calm) => {
    let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const brain = G.makeBrain(0, rnd), log = []; let t = 0;
    while (t < 3600) { t += 0.1; const n = brain.tick(0.1, t, calm); if (n) { brain.mark(n, t); log.push([n, t]); t += n === "turn" ? 2.7 : G.ACT[n].dur; } }
    return log;
  };
  test("reading and page turns dominate; surprises stay rare; cooldowns hold", () => {
    [7, 99, 12345].forEach((seed) => {
      const log = hour(seed, 999), count = (n) => log.filter((l) => l[0] === n).length;
      expect(count("turn")).toBeGreaterThan(150);
      Object.keys(G.PLAN).forEach((n) => {
        expect([n, count(n) > 0]).toEqual([n, true]);
        expect(count(n)).toBeLessThan(count("turn") / 3);
        const at = log.filter((l) => l[0] === n).map((l) => l[1]);
        at.forEach((v, i) => i && expect(v - at[i - 1]).toBeGreaterThanOrEqual(G.PLAN[n].cool));
        expect(at[0]).toBeGreaterThanOrEqual(G.PLAN[n].after);
      });
      const acts = log.filter((l) => l[0] !== "turn");
      acts.forEach((l, i) => i && expect(l[0]).not.toBe(acts[i - 1][0]));
    });
  });
  test("it does not fall asleep while someone is active", () => { expect(hour(5, 2).some((l) => l[0] === "sleepy")).toBe(false); });
  test("the encore is only for a double click: the scheduler never picks it", () => {
    expect(G.ACT).toHaveProperty("encore");
    expect(G.PLAN).not.toHaveProperty("encore");
    [7, 99, 12345].forEach((seed) => expect(hour(seed, 999).some((l) => l[0] === "encore")).toBe(false));
  });
});

describe("the way home after a drop", () => {
  const run = (x0, y0, x1, y1, size = 74) => {
    const f = Object.assign(G.planReturn(x0, y0, x1, y1, size), { x: x0, y: y0 }), pts = [];
    for (let t = 0; t <= f.hold + f.dur + 1e-9; t += 1 / 60) pts.push(G.returnPoint(f, t, x1, y1, size));
    pts.push(G.returnPoint(f, f.hold + f.dur, x1, y1, size));
    return { f, pts };
  };
  test("dropped below it rises, dropped above it drifts down", () => {
    expect(G.planReturn(100, 700, 400, 200, 74).kind).toBe("lift");
    expect(G.planReturn(100, 100, 400, 600, 74).kind).toBe("drift");
    expect(G.planReturn(100, 300, 400, 305, 74).kind).toBe("fly");
  });
  test.each([[200, 760, 900, 180], [500, 400, 505, 330], [900, 100, 300, 780], [400, 200, 400, 260]])("from %i,%i to %i,%i: ends on the seat, never hurries, never jumps", (x0, y0, x1, y1) => {
    const { f, pts } = run(x0, y0, x1, y1), end = pts[pts.length - 1], far = Math.hypot(x1 - x0, y1 - y0);
    expect(pts[0].x).toBeCloseTo(x0, 6); expect(pts[0].y).toBeCloseTo(y0, 6);
    expect(end.x).toBeCloseTo(x1, 6); expect(end.y).toBeCloseTo(y1, 6);
    expect(f.hold + f.dur).toBeGreaterThan(2);
    let last = 0;
    pts.slice(1, -1).forEach((p, i) => { const v = Math.hypot(p.x - pts[i].x, p.y - pts[i].y); expect(v).toBeLessThan(far * 0.02 + 2); expect(Math.abs(v - last)).toBeLessThan(0.9); last = v; });
    expect(last).toBeLessThan(1);                       /* arrives slowly */
  });
  test("poses on the way start and end at the reading pose", () => {
    ["lift", "drift"].forEach((k) => [{ h: 0, q: 0, swing: 0 }, { h: 1, q: 1, swing: 0 }].forEach((w) => Object.entries(G.returnPose(k, w, 1)).forEach(([key, v]) => {
      expect(G.READING).toHaveProperty(key);
      if (!["scan", "py"].includes(key)) expect([k, key, Math.abs(v) < 1e-6]).toEqual([k, key, true]);
    })));
  });
});

describe("the throw", () => {
  const size = 74, box = { l: 33, t: 135, r: 1407, b: 892 };
  /* a pointer moving at (vx, vy) px/s, one sample every 16 ms, the last one at time end */
  const swipe = (vx, vy, end = 96) => Array.from({ length: end / 16 + 1 }, (_, i) => ({ x: 200 + vx * i * 0.016, y: 500 + vy * i * 0.016, t: i * 16 }));
  const flyIt = (f) => { const pts = []; for (let i = 0; i * (1 / 60) < f.dur; i++) pts.push(G.throwPoint(f, i / 60)); pts.push(G.throwPoint(f, f.dur)); return pts; };
  const reach = (f) => Math.hypot(f.dx, f.dy);

  test("fling reads the speed of the last tenth of a second", () => {
    const fast = G.fling(swipe(2000, -1000), 96);
    expect(fast.vx).toBeCloseTo(2000, 0); expect(fast.vy).toBeCloseTo(-1000, 0);
    const slow = G.fling(swipe(120, -90), 96);
    expect(Math.hypot(slow.vx, slow.vy)).toBeCloseTo(150, 0);
  });
  test("fling: a pause before letting go, or a single sample, is no throw", () => {
    expect(G.fling(swipe(2000, 0), 400)).toEqual({ vx: 0, vy: 0 });
    const held = G.fling(swipe(2000, 0), 96 + 80);
    expect(held.vx).toBeLessThan(500);
    expect(G.fling([{ x: 1, y: 1, t: 10 }], 12)).toEqual({ vx: 0, vy: 0 });
    expect(G.fling([], 12)).toEqual({ vx: 0, vy: 0 });
  });
  test("slow is not a throw; faster goes further, never past the cap", () => {
    expect(G.planThrow(700, 500, 200, -200, size, box)).toBeNull();
    let last = 0;
    [400, 800, 1600, 3200, 6400, 40000].forEach((v) => {
      const f = G.planThrow(700, 500, 0, -v, size, box);
      expect(reach(f)).toBeGreaterThan(last); expect(reach(f)).toBeLessThanOrEqual(320);
      expect(f.dur).toBeGreaterThanOrEqual(0.5); expect(f.dur).toBeLessThanOrEqual(0.95);
      last = reach(f);
    });
  });
  test.each([[700, 500, 2500, 0], [700, 500, -900, 0], [700, 500, 0, -3000], [700, 500, 1200, 1800], [1380, 400, 4000, -200], [60, 160, -3000, -3000], [700, 880, 0, 2400], [10, 40, -800, -800]])("from %i,%i at %i,%i px/s: starts in the hand, stays inside, never jumps, ends almost still", (x0, y0, vx, vy) => {
    const f = G.planThrow(x0, y0, vx, vy, size, box), pts = flyIt(f), top = f.n * reach(f) / f.dur / 60;
    expect(pts[0].x).toBeCloseTo(x0, 6); expect(pts[0].y).toBeCloseTo(y0, 6);
    expect(Math.sign(f.dx)).toBe(Math.sign(vx)); expect(Math.sign(f.dy)).toBe(Math.sign(vy));
    pts.forEach((p) => {
      expect(p.x).toBeGreaterThanOrEqual(Math.min(box.l, x0)); expect(p.x).toBeLessThanOrEqual(Math.max(box.r, x0));
      expect(p.y).toBeGreaterThanOrEqual(Math.min(box.t, y0)); expect(p.y).toBeLessThanOrEqual(Math.max(box.b, y0));
    });
    pts.slice(1).forEach((p, i) => expect(Math.hypot(p.x - pts[i].x, p.y - pts[i].y)).toBeLessThanOrEqual(top + 0.01));
    const n = pts.length;
    expect(Math.hypot(pts[n - 1].x - pts[n - 2].x, pts[n - 1].y - pts[n - 2].y)).toBeLessThan(1);
    expect(pts[n - 1].q).toBe(1);
  });
  test("it says which wall it met", () => {
    const f = G.planThrow(1380, 500, 3000, 0, size, box);
    expect(flyIt(f).some((p) => p.hit === "r")).toBe(true);
  });
  test.each([[900, 0], [-3000, -500], [0, 2000]])("its pose uses real keys and is all gone at the end (%i,%i)", (vx, vy) => {
    const f = G.planThrow(700, 500, vx, vy, size, box);
    Object.entries(G.throwPose(f, G.throwPoint(f, f.dur))).forEach(([key, v]) => {
      expect(G.READING).toHaveProperty(key);
      expect([key, Math.abs(v) < 1e-9]).toEqual([key, true]);
    });
    Object.keys(G.throwPose(f, G.throwPoint(f, f.dur / 3))).forEach((key) => expect(G.READING).toHaveProperty(key));
  });
});

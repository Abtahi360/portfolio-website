/* ── Reading ghost ────────────────────────────────────────────
   A small ghost that reads on the edge of a card. It flies in when
   scrolling stops, leaves when scrolling starts, can be dragged or
   thrown, and now and then does something other than read. A double
   click or tap asks it for a small encore.

   How it is put together
     geometry   the book is a small 3D model projected to SVG. A turning
                sheet is a bent surface, and the hand is placed on the
                sheet's own corner, so the two cannot drift apart.
     pose       one flat object of numbers (body, face, book, hands).
     ACT        every activity is a table of keyframes added to the
                reading pose, plus timed events. Only one runs at a time.
     enter()    changes state. The difference between the old and the new
                pose fades out, so any state can be cut short smoothly.
     brain      picks the next activity: intervals, cooldowns, weights.
     travel     flight, seats, scroll and drag. Dropped below its seat it
                rises home on a stream of light; dropped above, it opens
                the book like a parachute and sways down. Let go while
                moving fast, it first sails on a little, bouncing softly
                off the edges, and then makes its own way home.

   Optional: window.READING_GHOST_CONFIG = { perches, floor, sizes }
   For trying things out: ReadingGhost.play("dev")
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  const { sin, cos, PI, min, max, abs, hypot, floor, random } = Math;
  const clamp = (v, a, b) => max(a, min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const smoother = (t) => t * t * t * (t * (6 * t - 15) + 10);
  /* steady speed with a soft start and stop: how something falls under a canopy */
  const cruise = (t, a) => (t < a ? t * t / (2 * a * (1 - a)) : t > 1 - a ? 1 - (1 - t) * (1 - t) / (2 * a * (1 - a)) : (t - a / 2) / (1 - a));
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rand = (a, b) => a + random() * (b - a);
  const pickOne = (list) => list[floor(random() * list.length)];

  /* ═══ Book geometry ══════════════════════════════════════════
     Units are the ghost's own: 100 wide. x runs from the spine, d from
     the edge nearest the viewer, z up from the paper.              */
  const PAGE_W = 23, PAGE_H = 21, SEG = 12, FOCAL = 95;
  const TILT = 0.88;                                   /* reading tilt, rad */
  const restAngle = (u) => 0.5 - 0.62 * u;             /* gentle bulge of an open page */

  /* Integrate a tangent angle into SEG + 1 points { x, z, a }. */
  function curve(angle) {
    const out = [{ x: 0, z: 0, a: angle(0) }], ds = PAGE_W / SEG;
    for (let i = 0; i < SEG; i++) {
      const a = angle((i + 0.5) / SEG), p = out[i];
      out.push({ x: p.x + cos(a) * ds, z: p.z + sin(a) * ds, a });
    }
    return out;
  }
  const REST = curve(restAngle);
  const restZ = (x) => {
    x = abs(x);
    for (let i = 1; i <= SEG; i++) if (x <= REST[i].x) return lerp(REST[i - 1].z, REST[i].z, (x - REST[i - 1].x) / (REST[i].x - REST[i - 1].x));
    return REST[SEG].z;
  };

  /* A sheet on its way over. q 0→1 is the turn, dir 1 forward (right to
     left) and -1 back. depth 0 is the far edge, whose corner the hand holds:
     it is the tip that shows while the page is up. depth 1 is the near edge. */
  function sheetCurve(s, depth) {
    const e0 = s.dir > 0 ? s.q : 1 - s.q, bell = sin(PI * s.q);
    const e = clamp(e0 + s.dir * s.twist * bell * (0.5 - depth), 0, 1);
    const pts = curve((u) => {
      const flat = lerp(restAngle(u), PI - restAngle(u), e);
      const bend = s.curl * bell * cos(PI * s.q * 0.95) * (u - 0.35);           /* edge leads, then trails */
      const peel = s.peel * 1.5 * smooth(0.45, 1, u) * (1 - 0.8 * depth);       /* corner lifted by the hand */
      const air = s.air * u * (1 - 0.35 * depth);                               /* last flutter as it lands */
      return flat + s.dir * (bend + peel - air);
    });
    pts.forEach((p) => { p.z = max(p.z, restZ(p.x) * smooth(0, 6, abs(p.x))); });
    return pts;
  }

  function projector(o) {
    const st = sin(o.tilt), ct = cos(o.tilt), sr = sin(o.rot), cr = cos(o.rot);
    return (x, d, z) => {
      const dd = d - PAGE_H / 2, up = dd * st + z * ct, k = (FOCAL / (FOCAL + dd * ct - z * st)) * o.scale;
      const sx = x * k, sy = -up * k;
      return [o.x + sx * cr - sy * sr, o.y + sx * sr + sy * cr];
    };
  }

  const fmt = (p) => p[0].toFixed(2) + " " + p[1].toFixed(2);
  const poly = (pts) => "M" + pts.map(fmt).join("L") + "Z";
  const area = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const light = (a) => 1 - 0.27 * sin(a) * sin(a) + 0.03 * cos(a);
  const paper = (l, back) => {
    const m = clamp((1 - l) / 0.36, 0, 1), to = back ? [150, 172, 226] : [165, 184, 230];
    return "rgb(" + [255, 255, 255].map((v, i) => Math.round(lerp(v, to[i], m))).join(",") + ")";
  };

  /* Deterministic page contents: prose, code or a figure. */
  function pageOf(n) {
    const h = (k) => { const v = sin(n * 91.7 + k * 37.3) * 43758.5453; return v - floor(v); };
    const kind = ((n % 5) + 5) % 5, ink = [], hot = [];
    const rows = [17.6, 14.7, 11.8, 8.9, 6, 3.1];
    if (kind === 2) {                                                            /* code */
      [0, 1, 2, 2, 1, 0].forEach((tab, i) => { const a = 4 + tab * 2.4, b = a + 3 + h(i) * 4; hot.push([rows[i], a, b]); ink.push([rows[i], b + 1.2, min(20, b + 3 + h(i + 9) * 7)]); });
    } else if (kind === 4) {                                                     /* figure and caption */
      for (let i = 0; i < 6; i++) hot.push([9 + (i * 0.9 + h(i) * 2.2), 5 + i * 2.3, 7.3 + i * 2.3]);
      ink.push([7.6, 4, 20], [4.8, 4, 19], [2.6, 4, 12]);
    } else {
      rows.forEach((d, i) => { ink.push([d, 4, i === 5 || (i === 2 && h(3) > 0.5) ? 9 + h(i) * 7 : 18.5 + h(i) * 2]); });
      if (kind === 0) hot.push([rows[1], 8, 13]);
    }
    return { ink, hot };
  }

  /* ═══ State names, activities, timing ════════════════════════ */
  /* Every number a pose is made of. Activities add to these.       */
  const READING = {
    morph: 0, sx: 1, sy: 1, rot: 0, gx: 0, gy: 0, alpha: 1,
    fx: 0, fy: 0, fr: 0,                                   /* face shift and tilt */
    px: 0, py: 1.9, scan: 1, lid: 0, eye: 1, glow: 0,      /* gaze */
    gly: 0, glr: 0, mouth: 0,                              /* glasses, mouth */
    bx: 50, by: 82.5, tilt: TILT, brot: 0, bscale: 1, fold: 0,
    lw: 0, lx: 25, ly: 80, rw: 0, rx: 75, ry: 80,          /* hands: weight away from the book */
    lens: 0,
    yaw: 0, happy: 0, cap: 0                               /* turning on the spot, smiling eyes, the tassel */
  };
  const FLYING = { morph: 1, mouth: 1, py: -1.9, scan: -1, by: -3, bscale: -0.12, fold: 0.42 };

  /* ═══ The way home after a drop ═════════════════════════════
     lift   from below: crouch, then rise, a little past the seat, and settle
     drift  from above: book overhead, then a pendulum fall like a leaf
     t is seconds since the drop. Both start at (x0, y0) and end on (x1, y1). */
  function planReturn(x0, y0, x1, y1, size) {
    const dx = x1 - x0, dy = y1 - y0, far = hypot(dx, dy);
    const kind = dy < -size * 0.35 ? "lift" : dy > size * 0.35 ? "drift" : "fly";
    if (kind === "lift") return { kind, hold: 0.42, dur: clamp(1.7 + far / 420, 1.9, 3.6), amp: clamp(far * 0.045, 5, 22), turns: far > 320 ? 1.5 : 1 };
    if (kind === "drift") { const dur = clamp(2.1 + far / 230, 2.6, 5); return { kind, hold: 0.55, dur, amp: clamp(dy * 0.14, 7, 34), turns: max(1, Math.round(dur / 1.7)), way: dx < 0 ? -1 : 1 }; }
    return { kind, hold: 0, dur: clamp(1.3 + far / 420, 1.4, 2.8) };
  }
  function returnPoint(f, t, x1, y1, size) {
    const h = clamp(t / f.hold, 0, 1), q = clamp((t - f.hold) / f.dur, 0, 1), beat = sin(PI * h) * (h < 1 ? 1 : 0);
    if (f.kind === "lift") {
      const p = smoother(q), over = smooth(0.5, 0.82, q) * (1 - smooth(0.82, 1, q));
      return { q, h, swing: 0, x: lerp(f.x, x1, p) + sin(q * PI * 2 * f.turns) * f.amp * sin(PI * q), y: lerp(f.y, y1, p) + beat * size * 0.08 - over * size * 0.16 };
    }
    const ph = q * PI * 2 * f.turns, env = smooth(0, 0.14, q) * (1 - smooth(0.76, 1, q)), sway = sin(ph) * f.way * env;
    return { q, h, swing: sway, x: lerp(f.x, x1, smooth(0, 1, q)) + sway * f.amp, y: lerp(f.y, y1, cruise(q, 0.2)) - beat * size * 0.07 + cos(2 * ph) * env * size * 0.03 };
  }
  /* amounts added to the reading pose on the way; look is -1..1 towards the seat */
  function returnPose(kind, w, look) {
    if (kind === "lift") {
      const crouch = sin(PI * w.h) * (w.h < 1 ? 1 : 0), go = smooth(0, 0.22, w.q) * (1 - smooth(0.72, 0.98, w.q)), on = smooth(0.1, 1, w.h), end = 1 - smooth(0.86, 1, w.q);
      return { morph: on * end, sy: -0.13 * crouch + 0.1 * go, sx: 0.09 * crouch - 0.06 * go, py: -5.2 * on * end, px: look * 2.4 * on * end, scan: -1, fy: -1.6 * go, mouth: 0.55 * go, fold: 0.5 * on * end, by: -5 * on * end, bscale: -0.12 * on * end };
    }
    const up = smooth(0.05, 0.95, w.h), c = up * (1 - smooth(0.84, 1, w.q)), end = 1 - smooth(0.9, 1, w.q);
    return { morph: end * smooth(0, 0.6, w.h), tilt: 1.95 * c, by: -72 * c, bscale: 0.3 * c, fold: 0.3 * c, rot: -w.swing * 11, brot: w.swing * 0.05, py: 1.5 * up, px: look * 2 * up * end - w.swing * 1.2, scan: -1, fy: 1.2 * c, mouth: 0.5 * c, eye: 0.06 * c, sy: 0.03 * c };
  }

  /* ═══ Thrown ════════════════════════════════════════════════
     fling       the pointer's speed as it let go, from its last 0.1 s.
                 Timed up to the release, so a pause first counts as slow.
     planThrow   a short sail: quick off the hand, easing to a stop. The
                 distance grows with the speed but never passes 320 px.
     t is seconds since the throw; box is where the ghost's feet may go. */
  function fling(samples, now) {
    const i = samples.findIndex((s) => now - s.t <= 100);
    if (i < 0 || samples.length - i < 2) return { vx: 0, vy: 0 };
    const a = samples[i], b = samples[samples.length - 1], dt = max(16, now - a.t);
    return { vx: (b.x - a.x) / dt * 1000, vy: (b.y - a.y) / dt * 1000 };
  }
  function planThrow(x0, y0, vx, vy, size, box) {
    const speed = hypot(vx, vy);
    if (speed < 350) return null;
    const most = clamp(min(box.r - box.l, box.b - box.t) * 0.45, 120, 320), reach = most * (1 - Math.exp(-speed * 0.22 / most));
    const dur = clamp(0.45 + reach / 700, 0.5, 0.95), n = clamp(speed * dur / reach, 2, 5);   /* n: it leaves at about the hand's speed */
    return {
      kind: "throw", x: x0, y: y0, dx: vx / speed * reach, dy: vy / speed * reach, dur, n,
      power: smooth(350, 2600, speed), way: vx < 0 ? -1 : 1, spin: speed > 1300,
      box: { l: min(box.l, x0), t: min(box.t, y0), r: max(box.r, x0), b: max(box.b, y0) }
    };
  }
  /* where it is t seconds on; a wall gives back part of the way, softly */
  function throwPoint(f, t) {
    const q = clamp(t / f.dur, 0, 1), p = 1 - Math.pow(1 - q, f.n), b = f.box;
    let hit = "";
    const fold = (v, lo, hi, a, z) => {
      if (v < lo) { hit += a; v = lo + (lo - v) * 0.45; } else if (v > hi) { hit += z; v = hi - (v - hi) * 0.45; }
      return clamp(v, lo, hi);
    };
    return { q, x: fold(f.x + f.dx * p, b.l, b.r, "l", "r"), y: fold(f.y + f.dy * p, b.t, b.b, "t", "b"), hit };
  }
  /* amounts added to the reading pose while it sails; all gone by the end */
  function throwPose(f, w) {
    const go = 1 - smooth(0.55, 1, w.q), k = f.power * go, far = hypot(f.dx, f.dy) || 1, ux = f.dx / far, uy = f.dy / far;
    const th = f.spin && w.q < 0.8 ? f.way * PI * 2 * smoother(w.q / 0.8) : 0;          /* one full turn: 360° is 0 again */
    const hand = (key, to) => (to - READING[key]) * go;
    return {
      morph: go, scan: -go, eye: 0.22 * go, mouth: 0.9 * go,
      sx: k * (0.08 * abs(ux) - 0.05 * abs(uy)), sy: k * (0.1 * abs(uy) - 0.05 * abs(ux)),
      px: ux * 2.6 * go, py: (uy * 2.6 - READING.py) * go,
      gly: -2.5 * k * Math.sign(f.dy), fold: 0.55 * go, by: -4 * go, bscale: -0.1 * go,          /* glasses lag, book hugged */
      lw: go, lx: hand("lx", 14), ly: hand("ly", 46), rw: go, rx: hand("rx", 86), ry: hand("ry", 46),
      /* the drawing turns about (50,80); gx and gy keep the middle of the body where it was */
      rot: f.spin ? th * 180 / PI : f.way * 14 * k, gx: -22 * sin(th), gy: -22 + 22 * cos(th)
    };
  }

  const SNIPPETS = [
    ["$ python train.py", "epoch 3/10 ...", "ValueError: bad shape", "✓ training resumed"],
    ["$ mvn spring-boot:run", "GET /api/projects", "500 NullPointer", "✓ 200 OK"],
    ["$ pytest -q", "....F.", "AssertionError: labels", "✓ 6 passed"],
    ["$ git merge main", "Auto-merging model.py", "CONFLICT (content)", "✓ conflict resolved"]
  ];

  /* keys: { pose key: [[second, amount added], ...] }, eased between.
     on:   [[second, function]] fired once.  live: every frame.     */
  const ACT = {
    turn: {
      label: "Page Turning",
      setup(g, o) {
        const dir = o.dir || (random() < 0.14 && g.page > 1 ? -1 : 1);
        const a = { dir, dur: rand(2.3, 3.1), hold: random() < 0.3 ? rand(0.25, 0.6) : 0, reach: rand(1.6, 4), nod: rand(-2, 2) };
        g.sheet = { dir, q: 0, peel: 0, air: 0, curl: rand(2.1, 3), twist: rand(0.14, 0.34), flutter: rand(0.1, 0.24), grip: PAGE_H - a.reach };
        a.total = a.dur + a.hold;
        return a;
      },
      live(g, t, p, a) {
        /* a.hold keeps the corner lifted while the last line is finished */
        const lift = a.dur * 0.29, u = (t < lift ? t : max(lift, t - a.hold)) / a.dur, s = g.sheet;
        const side = a.dir > 0 ? "r" : "l", other = a.dir > 0 ? "l" : "r";
        if (s && !s.loose) {
          s.peel = smooth(0.14, 0.29, u) * (1 - smooth(0.36, 0.62, u));
          s.q = smooth(0.25, 0.85, u);
          s.air = s.flutter * sin(clamp((u - 0.8) / 0.2, 0, 1) * PI) * smooth(0.8, 0.86, u);
          if (s.q < 0.54 || !a.let) a.let = g.corner(p);                             /* past the top the page falls on its own */
          p[side + "x"] = a.let[0]; p[side + "y"] = a.let[1] + 2.4;
          if (u >= 1) g.commitSheet();
        } else { p[side + "x"] = READING[side + "x"]; p[side + "y"] = READING[side + "y"]; }
        p[side + "w"] = smooth(0, 0.15, u) * (1 - smooth(0.575, 0.8, u));
        /* the other thumb lifts to let the page in */
        const make = sin(clamp((u - 0.7) / 0.25, 0, 1) * PI);
        p[other + "w"] = make * 0.9;
        const r = g.rim(p, a.dir > 0 ? -1 : 1);
        p[other + "x"] = r[0] - a.dir * 2.2; p[other + "y"] = r[1] - 2.4;
        const watch = smooth(0.02, 0.14, u) * (1 - smooth(0.86, 1, u));
        p.scan -= watch;
        p.px += watch * clamp((p[side + "x"] - 50) * 0.11, -2.8, 2.8);
        p.py += watch * 0.7; p.fy -= watch * 1.8;
        p.fr += watch * a.nod;
      }
    },

    glasses: {
      label: "Glasses Adjustment", dur: 1.9,
      setup: () => ({ right: random() < 0.6 }),
      keys: { gly: [[0, 0], [0.55, 1], [0.95, -1.6], [1.4, 0]], fy: [[0.5, 0], [0.95, -0.7], [1.5, 0]], glr: [[0.5, 0], [0.75, -3], [1.05, 1], [1.4, 0]], lid: [[0.6, 0], [0.85, 0.5], [1.1, 0]], scan: [[0, 0], [0.3, -1], [1.5, -1], [1.9, 0]] },
      on: [[1.0, (g) => g.glint()]],
      live(g, t, p, a) {
        const s = a.right ? "r" : "l";
        p[s + "w"] = smooth(0, 0.5, t) * (1 - smooth(1.2, 1.8, t));
        p[s + "x"] = a.right ? 73.5 : 26.5;
        p[s + "y"] = 52 + p.gly;
      }
    },

    think: {
      label: "Thinking", dur: 4.6,
      setup: () => ({ way: random() < 0.5 ? -1 : 1, idea: random() < 0.5 }),
      keys: { scan: [[0, 0], [0.4, -1], [4, -1], [4.5, 0]], py: [[0, 0], [0.9, 0.4], [1.3, -4.4], [3.4, -4.4], [4.1, 0]], fy: [[0, 0], [1.3, -1], [3.6, -1], [4.3, 0]] },
      on: [
        [1.2, (g, a) => { a.bubble = g.bubble('<span class="rg-dots"><i></i><i></i><i></i></span>', a.idea ? 1.7 : 2.3, a.way); }],
        [3.0, (g, a) => { if (a.idea) { g.prop("rg-bulb", BULB, 50 + a.way * 22, 6, 1.1); g.glint(); } }]
      ],
      live(g, t, p, a) {
        const k = smooth(0.2, 1.1, t) * (1 - smooth(3.7, 4.5, t));
        p.fr += a.way * 7 * k; p.rot += a.way * 2.5 * k; p.px += a.way * 2.6 * smooth(1, 1.5, t) * (1 - smooth(3.5, 4.1, t));
        const s = a.way > 0 ? "r" : "l";
        p[s + "w"] = k; p[s + "x"] = 50 + a.way * 9; p[s + "y"] = 69 + sin(t * 5) * 0.5;
      }
    },

    research: {
      label: "Research", dur: 6.6,
      keys: { lens: [[0.35, 0], [0.8, 1], [5.6, 1], [6.1, 0]], fy: [[0.3, 0], [1.1, 1.6], [4.4, 1.6], [4.7, -0.6], [5.6, 0]], eye: [[4.35, 0], [4.55, 0.22], [5.2, 0]], scan: [[0, 0], [0.4, -1], [5.9, -1], [6.5, 0]], rw: [[0, 0], [0.6, 1], [5.7, 1], [6.5, 0]] },
      on: [[4.4, (g) => { g.spark(...g.at(g.now.rx - 9, g.now.ry - 10), 5); g.glint(); }]],
      live(g, t, p) {
        const path = [[0.6, 80, 84], [1.5, 47, 84], [2.6, 48, 92], [3.6, 77, 87], [4.4, 71, 91], [5.6, 71, 90], [6.3, 80, 86]];
        p.rx = track(path.map((k) => [k[0], k[1]]), t); p.ry = track(path.map((k) => [k[0], k[2]]), t) + sin(t * 3) * 0.5;
        const k = smooth(0.7, 1.2, t) * (1 - smooth(5.4, 6, t));
        p.px += k * clamp((p.rx - 59) * 0.13, -2.8, 2.8); p.py += k * 0.8; p.fr += k * (p.rx - 60) * 0.12;
      }
    },

    float: {
      label: "Magical Floating", dur: 6,
      keys: { gy: [[0, 0], [0.25, 1.5], [1.5, -13], [4.4, -13], [5.6, 0]], morph: [[0.2, 0], [1.2, 1], [4.6, 1], [5.5, 0]], sy: [[0, 0], [0.25, -0.05], [0.8, 0.03], [1.6, 0], [5.45, 0], [5.65, -0.06], [6, 0]] },
      on: [0.5, 1.1, 1.8, 2.5, 3.2, 3.9].map((s) => [s, (g) => g.spark(...g.at(rand(25, 75), 98), 2)]),
      live(g, t, p) {
        const k = smooth(0.8, 1.8, t) * (1 - smooth(4, 5.2, t));
        p.gy += k * sin(t * 2.6) * 2.2; p.gx += k * sin(t * 1.5) * 3; p.rot += k * sin(t * 1.5 + 0.6) * 3.4;
        p.by += k * sin(t * 2.6 - 0.9) * 1.1; p.brot += k * sin(t * 1.5 - 0.5) * 0.05;       /* the book follows a beat late */
      }
    },

    surprise: {
      label: "Surprise", dur: 2.9,
      setup: (g) => ({ way: g.pointer.x > g.x ? 1 : -1 }),
      keys: { eye: [[0, 0], [0.16, 0.34], [1.5, 0.3], [2.2, 0]], gy: [[0, 0], [0.18, -6], [0.45, 0], [0.6, -1], [0.75, 0]], sy: [[0, 0], [0.16, 0.08], [0.48, -0.05], [0.8, 0]], gly: [[0.08, 0], [0.26, -3.2], [0.5, 0]], mouth: [[0, 0], [0.18, 0.9], [1.4, 0.8], [2, 0]], scan: [[0, 0], [0.12, -1], [2.2, -1], [2.8, 0]], py: [[0, 0], [0.15, -3], [1.8, -3], [2.5, 0]] },
      on: [[0.12, (g, a) => g.bubble("!", 1.3, a.way)]],
      live(g, t, p, a) { p.px += a.way * 3 * smooth(0.05, 0.2, t) * (1 - smooth(1.8, 2.5, t)); }
    },

    sleepy: {
      label: "Sleepy", dur: 11,
      keys: {
        mouth: [[0.3, 0], [0.9, 1.5], [1.5, 1.5], [2, 0], [8.05, 0], [8.2, 0.6], [8.8, 0]],
        lid: [[0.2, 0], [0.9, 0.85], [1.6, 0.85], [2.1, 0.3], [2.9, 0.75], [3.2, 0.35], [4, 1], [8, 1], [8.1, 0]],
        lw: [[0.2, 0], [0.8, 1], [1.6, 1], [2.3, 0], [8.8, 0], [9.3, 1], [9.9, 1], [10.5, 0]],
        fy: [[0, 0], [0.9, -1.4], [2, 0], [3, 1.6], [3.3, 0.8], [4.2, 4], [8, 4], [8.15, -1], [9, 0]],
        fr: [[2.2, 0], [4.2, 9], [8, 9], [8.2, 0]], rot: [[2.6, 0], [4.4, 3], [8, 3], [8.2, 0]],
        gy: [[8, 0], [8.14, -5], [8.4, 0]], eye: [[8, 0], [8.12, 0.32], [8.9, 0.2], [9.6, 0]],
        by: [[3, 0], [4.4, 1.2], [8, 1.2], [8.3, 0]], tilt: [[3, 0], [4.4, -0.2], [8, -0.2], [8.3, 0]],
        glr: [[3.6, 0], [4.4, 7], [9.4, 7], [9.8, 0]], gly: [[3.6, 0], [4.4, 2.4], [9.4, 2.4], [9.8, -0.8], [10.2, 0]],
        scan: [[0, 0], [0.3, -1], [10, -1], [10.8, 0]], py: [[8, 0], [8.1, -2], [9.2, -2], [10, 0]], px: [[8.15, 0], [8.4, 2.6], [8.75, -2.6], [9.2, 0]]
      },
      on: [[4.6, (g) => g.zed(0)], [5.6, (g) => g.zed(1)], [6.6, (g) => g.zed(2)], [9.9, (g) => g.glint()]],
      live(g, t, p) {
        const asleep = smooth(4, 4.8, t) * (1 - smooth(7.8, 8, t));
        p.sy += asleep * sin(t * 2.3) * 0.022;
        p.lx = t < 5 ? 46 : 26.5; p.ly = t < 5 ? 65 : 53;                        /* hides the yawn, later fixes the glasses */
      }
    },

    dev: {
      label: "Developer Mode", dur: 9.8,
      setup: (g) => ({ text: pickOne(SNIPPETS), slot: g.findSlot(152, 66) }),
      keys: {
        eye: [[0, 0], [0.4, 0.16], [1.2, 0], [4.35, 0], [4.5, 0.3], [5.3, 0.05], [6.8, 0]],
        scan: [[0, 0], [0.2, -1], [9, -1], [9.7, 0]], py: [[0, 0], [0.4, 0.6], [1.2, -3.4], [8.2, -3.4], [9, 0]],
        by: [[1, 0], [1.5, 1.5], [8.4, 1.5], [9.1, 0]], bscale: [[1, 0], [1.5, -0.12], [8.4, -0.12], [9.1, 0]],
        lw: [[1, 0], [1.5, 1], [8.3, 1], [9.1, 0]], rw: [[1, 0], [1.5, 1], [8.3, 1], [9.1, 0]],
        gly: [[4.35, 0], [4.5, -2.6], [4.75, 0]], gy: [[4.35, 0], [4.5, -3], [4.8, 0], [6.75, 0], [6.95, -5], [7.2, 0], [7.4, -2.5], [7.6, 0]],
        mouth: [[4.35, 0], [4.5, 0.75], [5.2, 0], [6.7, 0], [6.9, 0.8], [7.9, 0.6], [8.4, 0]]
      },
      on: [
        [0.35, (g) => ["{ }", "</>", "=>", "( )", ";"].forEach((s, i) => g.glyph(s, i))],
        [1.15, (g, a) => { a.term = g.terminal(a.slot); }],
        [4.3, (g, a) => { a.bug = g.bug(a.term, a.slot); if (a.term) a.term.line(2, a.text[2], "is-err"); }],
        [6.2, (g, a) => g.cast(a.bug)],
        [6.62, (g, a) => { g.fixed(a.bug); if (a.term) a.term.line(2, a.text[3], "is-ok"); }],
        [8.3, (g, a) => { if (a.term) a.term.close(); }]
      ],
      live(g, t, p, a) {
        const way = a.slot ? a.slot.way : 1, look = smooth(1.1, 1.5, t) * (1 - smooth(8.2, 9, t));
        p.px += way * 2.8 * look; p.fr += way * 4 * look;
        if (a.term && t > 1.4 && t < 4.2) a.term.type(a.text, (t - 1.4) * 17);
        /* typing in the air, one hand after the other */
        const typing = smooth(1.4, 1.6, t) * (1 - smooth(4.1, 4.3, t)), beat = floor(t * 7.5);
        const tap = (n) => (beat % 2 === n ? abs(sin(t * 7.5 * PI)) : 0) * typing * 5;
        p.lx = 32 + sin(beat * 2.4) * 2.5 * typing; p.ly = 61 + tap(0);
        p.rx = 68 + sin(beat * 1.7) * 2.5 * typing; p.ry = 61 + tap(1);
        if (typing > 0.6 && beat !== a.beat) { a.beat = beat; g.tap(beat % 2 ? p.rx : p.lx, 72); }
        /* the spell: two circles with the near hand, then a flick at the bug */
        const spell = smooth(5, 5.3, t) * (1 - smooth(6.55, 6.9, t)), s = way > 0 ? "r" : "l";
        const ang = (t - 5) * 10.5 * way, flick = smooth(6.12, 6.24, t);
        p[s + "x"] = lerp(p[s + "x"], 50 + way * (33 + 8 * flick) + cos(ang) * 6 * (1 - flick), spell);
        p[s + "y"] = lerp(p[s + "y"], 50 - 7 * flick + sin(ang) * 6 * (1 - flick), spell);
        if (spell > 0.8 && flick === 0 && t - (a.last || 0) > 0.075) { a.last = t; g.spark(...g.at(p[s + "x"], p[s + "y"]), 1); }
        const cheer = smooth(6.7, 6.9, t) * (1 - smooth(7.7, 8.2, t));
        p.lx = lerp(p.lx, 17, cheer); p.ly = lerp(p.ly, 53, cheer); p.rx = lerp(p.rx, 83, cheer); p.ry = lerp(p.ry, 53, cheer);
      }
    },

    spooky: {
      label: "Cute Spooky", dur: 5.4,
      setup: (g) => ({ way: g.roomSide() }),
      keys: {
        tilt: [[0.35, 0], [0.8, -2.45], [2.75, -2.45], [2.98, 0]], by: [[0.35, 0], [0.8, -16.5], [2.75, -16.5], [3, 1], [4.6, 0]], bscale: [[0.35, 0], [0.8, 0.34], [2.75, 0.34], [3, 0]],
        sy: [[0.4, 0], [0.85, -0.24], [1.6, -0.24], [1.95, -0.05], [2.7, -0.05], [2.85, -0.16], [3, 0.1], [3.35, 0]], sx: [[0.4, 0], [0.85, 0.06], [1.6, 0.06], [2, 0]],
        glow: [[0.8, 0], [1.2, 1], [2.7, 1], [3, 0]], alpha: [[0.7, 0], [1.1, -0.18], [2.6, -0.18], [2.8, 0], [3.5, 0], [3.95, -0.62], [4.25, -0.62], [4.8, 0]],
        eye: [[0.05, 0], [0.2, 0.2], [0.8, 0], [2.8, 0], [2.95, 0.3], [3.8, 0.1], [4.4, 0]], mouth: [[2.8, 0], [2.95, 1.25], [3.6, 1.1], [4.1, 0]],
        gy: [[2.75, 0], [3, -9], [3.5, -7], [4.6, 0]], morph: [[2.8, 0], [3.1, 1], [4, 1], [4.8, 0]],
        lw: [[2.72, 0], [2.95, 1], [3.8, 1], [4.6, 0]], rw: [[2.72, 0], [2.95, 1], [3.8, 1], [4.6, 0]], scan: [[0, 0], [0.1, -1], [4.8, -1], [5.3, 0]],
        py: [[0.1, 0], [0.25, -2], [0.8, 0], [1.6, 0], [1.9, -2], [4.3, -2], [5, 0]]
      },
      on: [[2.92, (g, a) => { g.bubble("Boo!", 1.35, a.way); g.spark(...g.at(50, 40), 6); }]],
      live(g, t, p, a) {
        p.px += a.way * 3 * smooth(0.05, 0.18, t) * (1 - smooth(0.5, 0.8, t));
        p.px += 3 * (smooth(1.95, 2.1, t) - 2 * smooth(2.25, 2.4, t) + smooth(2.6, 2.75, t));    /* peek right, then left */
        const shiver = smooth(0.85, 1, t) * (1 - smooth(1.55, 1.7, t));
        p.brot += shiver * sin(t * 44) * 0.022;
        const wave = smooth(2.9, 3.1, t) * (1 - smooth(3.6, 4, t)) * sin(t * 15) * 2;
        p.lx = 15; p.ly = 47 + wave; p.rx = 85; p.ry = 47 - wave;
      }
    },

    /* Only on a double click or tap (see tap()): the scheduler never picks it.
       The book is tossed up and lands as a mortarboard, a pirouette, "Ta-da!",
       a bow with the cap held out, and back to the page. */
    encore: {
      label: "Encore", dur: 5.4,
      setup: (g) => { const way = g.roomSide(); g.tassel = -way; return { way }; },
      keys: {
        scan: [[0, 0], [0.2, -1], [4.9, -1], [5.35, 0]],
        py: [[0, 0], [0.22, -5], [0.42, -3], [0.75, -5.5], [1.15, -4], [1.45, -1.9], [4.7, -1.9], [5.2, 0]],
        eye: [[0, 0], [0.22, 0.22], [1, 0.15], [1.35, 0]],
        mouth: [[0.2, 0], [0.45, 0.6], [1.05, 0.5], [1.25, 0], [2.55, 0], [2.7, 1.1], [3.3, 0.9], [3.65, 0.3], [4.4, 0.3], [4.8, 0]],
        happy: [[2.55, 0], [2.68, 1], [4.6, 1], [4.85, 0]],
        sy: [[0, 0], [0.25, -0.1], [0.45, 0.07], [0.75, 0], [1.15, 0.02], [1.3, -0.15], [1.48, 0.05], [1.65, 0], [2.5, 0], [2.62, -0.09], [2.8, 0.03], [2.95, 0]],
        gly: [[1.18, 0], [1.3, 3.4], [1.46, -1.2], [1.62, 0]],
        gy: [[0, 0], [0.25, 1.5], [0.45, -2], [0.7, 0], [1.45, 0], [1.9, -8], [2.25, -8], [2.6, 0]],
        morph: [[1.45, 0], [1.75, 1], [2.3, 1], [2.6, 0]],
        by: [[0.28, 0], [0.38, 1.5], [0.78, -88.5], [1.2, -63.5], [3.3, -63.5], [3.7, -16.5], [4.25, -16.5], [4.85, 0]],
        tilt: [[0.45, 0], [1.2, 2.66], [4.2, 2.66], [4.8, 0]],
        bscale: [[0.6, 0], [1.2, -0.03], [4.4, -0.03], [4.9, 0]],
        fold: [[0.35, 0], [0.7, 0.45], [1.2, 0.02], [4.2, 0.02], [4.5, 0.6], [5, 0]],
        cap: [[1.05, 0], [1.3, 1], [4.2, 1], [4.65, 0]],
        lw: [[0.28, 0], [0.45, 1], [1.05, 1], [1.35, 0], [2.45, 0], [2.7, 1], [4.45, 1], [4.85, 0]],
        rw: [[0.28, 0], [0.45, 1], [1.05, 1], [1.35, 0], [2.45, 0], [2.7, 1], [4.45, 1], [4.85, 0]],
        lx: [[0.28, 0], [0.5, -3], [2.4, -3], [2.7, -10], [4.5, -10], [5, 0]], ly: [[0.28, 0], [0.5, -34], [2.4, -34], [2.7, -33], [4.5, -33], [5, 0]],
        rx: [[0.28, 0], [0.5, 3], [2.4, 3], [2.7, 10], [4.5, 10], [5, 0]], ry: [[0.28, 0], [0.5, -34], [2.4, -34], [2.7, -33], [4.5, -33], [5, 0]]
      },
      on: [
        [1.2, (g) => g.spark(...g.at(50, 22), 6)],
        [1.5, (g) => g.ring(...g.at(50, 93), 0.9 * g.size, 800)],
        ...[1.6, 1.8, 2, 2.2, 2.4].map((s) => [s, (g) => g.spark(...g.at(rand(22, 78), 96), 2)]),
        [2.62, (g, a) => { g.bubble("Ta-da!", 1.1, a.way); g.confetti(); }],
        [4.9, (g) => g.glint()]
      ],
      live(g, t, p, a) {
        /* the tossed book turns over once, and the ghost once on the spot (360° is 0 again) */
        const toss = smoother(clamp((t - 0.4) / 0.75, 0, 1)), spin = smoother(clamp((t - 1.5) / 1, 0, 1));
        if (toss < 1) p.brot += a.way * PI * 2 * toss;
        if (spin < 1) p.yaw += a.way * PI * 2 * spin;
        /* the bow: off comes the cap, held out to one side, the other hand on the heart */
        const bow = smooth(3.2, 3.65, t) * (1 - smooth(4.2, 4.7, t)), s = a.way > 0 ? "r" : "l", o = a.way > 0 ? "l" : "r";
        p[s + "w"] *= 1 - smooth(3.05, 3.3, t);
        p.bx += a.way * 33 * bow; p.brot -= a.way * 0.25 * bow;
        p.rot += a.way * 7 * bow; p.sy -= 0.1 * bow; p.fy += 3.5 * bow;
        p[o + "x"] = lerp(p[o + "x"], 50 - a.way * 6, bow); p[o + "y"] = lerp(p[o + "y"], 70, bow);
        /* while it is worn, the cap rides the head as the body stretches */
        p.by -= 73 * (p.sy - 1) * smooth(1.1, 1.2, t) * (1 - smooth(3.2, 3.4, t));
      }
    }
  };

  function track(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth(keys[i - 1][0], keys[i][0], t));
    return keys[keys.length - 1][1];
  }

  /* weight: how often · cool: seconds before it may repeat · after: seconds of reading before the first time */
  const PLAN = {
    glasses: { weight: 3, cool: 24, after: 0 }, think: { weight: 3, cool: 30, after: 0 }, research: { weight: 2, cool: 45, after: 0 },
    float: { weight: 2, cool: 45, after: 0 }, surprise: { weight: 1.3, cool: 60, after: 10 },
    dev: { weight: 1.7, cool: 80, after: 14 }, spooky: { weight: 1.4, cool: 75, after: 14 }, sleepy: { weight: 1.2, cool: 120, after: 30, calm: 20 }
  };
  const TURN_EVERY = [5, 11], ACT_EVERY = [11, 21];

  /* Pure scheduler, so it can be tested without a page. now and calm in seconds. */
  function makeBrain(now, rnd) {
    rnd = rnd || random;
    const span = (r) => r[0] + rnd() * (r[1] - r[0]);
    const b = {
      read: 0, last: "", done: {}, turnIn: 2.6 + rnd() * 1.4, actIn: 9 + rnd() * 3,
      /* dt seconds of undisturbed reading have passed: returns a state to enter, or "" */
      tick(dt, time, calm) {
        b.read += dt; b.turnIn -= dt; b.actIn -= dt;
        if (b.actIn <= 0) {
          const open = Object.keys(PLAN).filter((k) => k !== b.last && b.read >= PLAN[k].after && calm >= (PLAN[k].calm || 0) && (b.done[k] === undefined || time - b.done[k] >= PLAN[k].cool));
          if (open.length) {
            const w = open.map((k) => PLAN[k].weight * (b.done[k] === undefined ? 1.6 : 1));
            let r = rnd() * w.reduce((x, y) => x + y, 0), i = 0;
            while (i < w.length - 1 && (r -= w[i]) > 0) i++;
            return open[i];
          }
          b.actIn = 3;
        }
        return b.turnIn <= 0 ? "turn" : "";
      },
      mark(name, time) {
        if (name === "turn") { b.turnIn = span(TURN_EVERY); b.actIn = max(b.actIn, 2.5); return; }
        b.done[name] = time; b.last = name; b.actIn = span(ACT_EVERY); b.turnIn = max(b.turnIn, 2.5);
      }
    };
    return b;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { makeBrain, sheetCurve, projector, REST, restZ, PAGE_W, PAGE_H, SEG, TILT, PLAN, ACT, READING, track, pageOf, planReturn, returnPoint, returnPose, fling, planThrow, throwPoint, throwPose };
    return;
  }

  /* ═══ Drawing ════════════════════════════════════════════════ */
  const NS = "http://www.w3.org/2000/svg";
  const FACE_SWING = 16;                                 /* how far the face slides as it turns: it stays inside the body */
  const OUT = 'stroke="var(--rg-line)"', FILL = 'fill="var(--rg-body)"';
  const BULB = '<svg viewBox="0 0 24 24"><path d="M12 3a7 7 0 0 1 4 12.7V18H8v-2.3A7 7 0 0 1 12 3z" fill="#fde047" stroke="#1e1b4b" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 21h6" stroke="#1e1b4b" stroke-width="2" stroke-linecap="round"/></svg>';
  const BUG = '<svg viewBox="0 0 24 24"><path d="M5 8l3 2M4 13h4M5 19l3-3M19 8l-3 2M20 13h-4M19 19l-3-3M9 5L7.5 2.5M15 5l1.5-2.5" stroke="#7f1d1d" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="12" cy="14" rx="5.5" ry="7" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.6"/><path d="M8 8.5a4 4 0 0 1 8 0z" fill="#7f1d1d"/><path d="M12 9v11.5" stroke="#7f1d1d" stroke-width="1.3"/><circle cx="9.7" cy="13" r="1.2" fill="#7f1d1d"/><circle cx="14.3" cy="16" r="1.2" fill="#7f1d1d"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#10b981"/><path d="M7 12.5l3.5 3.5L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* The two silhouettes of the original drawing, sitting and flying, with matching points. */
  const SIT = [22, 58, 22, 34, 34, 20, 50, 20, 66, 20, 78, 34, 78, 58, 78, 64, 78, 70, 78, 76, 78, 81, 86, 84, 86, 89, 86, 92, 83, 93, 79, 93, 73, 93, 60, 93, 50, 93, 43, 93, 37, 93, 31, 93, 21, 93, 14, 93, 14, 89, 14, 84, 22, 81, 22, 76, 22, 70, 22, 64, 22, 58];
  const FLY = [22, 58, 22, 34, 34, 20, 50, 20, 66, 20, 78, 34, 78, 58, 78, 66, 78.5, 72, 79.75, 77.25, 81, 82.5, 83, 87, 86, 92, 78, 96, 73, 92, 69, 88, 65, 96, 57, 96, 50, 88, 44, 96, 36, 96, 31, 88, 27, 93, 21, 95, 14, 91, 17, 86, 19, 81.5, 20.25, 76.4, 21.5, 71.25, 22, 65.5, 22, 58];
  function bodyPath(m, time) {
    let d = "";
    for (let i = 0; i < SIT.length; i += 2) {
      const x = lerp(SIT[i], FLY[i], m);
      let y = lerp(SIT[i + 1], FLY[i + 1], m);
      if (y > 80) y += m * sin(time * 7 + x * 0.16) * 1.5;                       /* the hem ripples in the air */
      d += (i === 0 ? "M" : i % 6 === 2 ? "C" : " ") + x.toFixed(2) + " " + y.toFixed(2);
    }
    return d + "Z";
  }

  const eye = (n, x) => `<g data-e="${n}"><g class="rg-blink"><circle cx="${x}" cy="47" r="4.4" fill="#1e1b4b"/><circle cx="${x + 1.32}" cy="45.46" r="1.5" fill="#fff"/></g></g>`;
  const arm = (n) => `<path data-e="${n}o" fill="none" ${OUT} stroke-width="9.2" stroke-linecap="round"/><path data-e="${n}i" fill="none" stroke="var(--rg-body)" stroke-width="5" stroke-linecap="round"/>`;
  const half = (n) => `<g data-e="cover${n}"><path data-e="cv${n}" fill="#2563eb" stroke="var(--rg-cover)" stroke-width="1.7" stroke-linejoin="round"/><path data-e="deco${n}" fill="none" stroke="#dbeafe" stroke-width="1.8" stroke-linecap="round"/></g>`;
  const leaf = (n) => `<g data-e="leaf${n}"><path data-e="stack${n}" fill="#c3d0ee" stroke="#8fa3d4" stroke-width=".5"/><path data-e="page${n}" fill="url(#rg-paper-${n})" stroke="#a9b9e2" stroke-width=".35"/><path data-e="ink${n}" fill="none" stroke="#8390b5" stroke-width="1" stroke-linecap="round"/><path data-e="hot${n}" fill="none" stroke="#0891b2" stroke-width="1.1" stroke-linecap="round"/></g>`;
  const SVG = `<svg viewBox="0 0 100 120" aria-hidden="true" focusable="false"><defs>
    ${["L", "R"].map((n) => `<linearGradient id="rg-paper-${n}">${[0, 0.25, 0.5, 0.75, 1].map((o) => { const u = n === "R" ? o : 1 - o; return `<stop offset="${o}" stop-color="${paper(light(restAngle(u)) - 0.1 * Math.pow(1 - u, 5))}"/>`; }).join("")}</linearGradient>`).join("")}
    <clipPath id="rg-lens-clip"><circle data-e="lensClip" r="7.6"/></clipPath></defs>
    <ellipse data-e="ground" cx="50" cy="94" rx="27" ry="2.2" fill="var(--rg-ground)" opacity="0"/>
    <g class="rg-squash"><g class="rg-breathe"><g data-e="root">
      <g data-e="body"><path data-e="shape" ${FILL} ${OUT} stroke-width="2.6"/>
        <g data-e="face"><ellipse cx="30" cy="60" rx="4.5" ry="2.8" fill="#fbb6ce"/><ellipse cx="70" cy="60" rx="4.5" ry="2.8" fill="#fbb6ce"/>
          <g data-e="glow" fill="#fef08a"><circle cx="39" cy="47" r="9"/><circle cx="61" cy="47" r="9"/></g>
          ${eye("eyeL", 39)}${eye("eyeR", 61)}<path data-e="shut" d="M35 47q4 4 8 0M57 47q4 4 8 0" fill="none" stroke="#1e1b4b" stroke-width="2.2" stroke-linecap="round"/><path data-e="smiling" d="M34.5 49q4.5-6.5 9 0M56.5 49q4.5-6.5 9 0" fill="none" stroke="#1e1b4b" stroke-width="2.4" stroke-linecap="round" opacity="0"/>
          <g data-e="glasses" fill="none" stroke="#1e1b4b" stroke-width="2.6"><circle cx="39" cy="47" r="10"/><circle cx="61" cy="47" r="10"/><path d="M49 46q1-1.5 2 0"/><path class="rg-glint" d="M35 52l6-10M57 52l6-10" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></g>
          <path data-e="smile" d="M45 61q5 4 10 0" fill="none" stroke="#1e1b4b" stroke-width="2.4" stroke-linecap="round"/><path data-e="mouth" d="M46 61a4 5 0 0 0 8 0z" fill="#1e1b4b"/></g></g>
      <g data-e="book">${half("L")}${half("R")}${leaf("L")}${leaf("R")}<path data-e="shade2" fill="#1e3a8a"/><path data-e="shade1" fill="#1e3a8a"/>
        <g data-e="sheet">${Array.from({ length: SEG }, () => '<g><path stroke-width=".45" stroke-linejoin="round"/><path fill="none" stroke="#8390b5" stroke-width="1" stroke-linecap="round"/><path fill="none" stroke="#0891b2" stroke-width="1.1" stroke-linecap="round"/></g>').join("")}<path data-e="edge" fill="none" stroke="#8fa3d4" stroke-width=".6" stroke-linejoin="round"/></g></g>
      <g data-e="tassel" display="none" fill="var(--rg-spark-c)" stroke="var(--rg-spark-c)" stroke-linecap="round" stroke-linejoin="round"><path data-e="cord" fill="none" stroke-width="1.6"/><path data-e="tuft" stroke-width="1"/><circle data-e="knob" r="2" stroke="none"/></g>
      <g data-e="lens"><path d="M5.5 6.5L11 13" stroke="var(--rg-tool)" stroke-width="5" stroke-linecap="round"/><path d="M5.5 6.5L11 13" stroke="#6366f1" stroke-width="2.4" stroke-linecap="round"/><circle r="8.2" fill="#f8fbff"/><g clip-path="url(#rg-lens-clip)"><path data-e="lensInk" fill="none" stroke="#64719c" stroke-width="1.9" stroke-linecap="round"/><path data-e="lensHot" fill="none" stroke="#0891b2" stroke-width="2.1" stroke-linecap="round"/></g><circle r="8.2" fill="#22d3ee" fill-opacity=".12" stroke="var(--rg-tool)" stroke-width="2.4"/><path d="M-5-2.5a5.6 5.6 0 0 1 4-3.2" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></g>
      ${arm("l")}${arm("r")}
    </g></g></g></svg>`;

  const cfg = Object.assign({
    /* footer-lift.js marks the footer while the page still covers it: not a seat then */
    perches: ".hero-meta, .hero-actions a, .exp-face, .edu-slab__face, .fp-screen, .xps-switch, .pub-filter-row, .sb-chip, .cs-hub, .contact-details, .contact-form-card, footer.is-uncovered",
    avoid: ".xp-card, .cert-card, .hero-orbit, .hero-highlight-stat-row, .exp-face, .edu-slab__face, .fp-screen, .fp-index, .contact-details, .contact-form-card",   /* never hover half over these */
    scope: "main > *, footer:not(.is-covered), .scroll-to-top",
    top: () => { const n = document.querySelector(".nav-shell"); return n ? n.getBoundingClientRect().bottom : 0; },
    floor: () => innerHeight,
    sizes: () => (innerWidth < 700 ? [56, 50] : [74, 66, 58])   /* a companion, not the subject: about one line of cards tall */
  }, window.READING_GHOST_CONFIG || {});

  const reduceMq = matchMedia("(prefers-reduced-motion: reduce)");
  let still = reduceMq.matches;
  const layer = document.createElement("div");
  layer.className = "rg-layer";
  layer.setAttribute("aria-hidden", "true");
  const el = document.createElement("div");
  el.className = "rg"; el.hidden = true;
  el.innerHTML = '<div class="rg-turn">' + SVG + '</div><div class="rg-hit" data-e="hit"></div>';
  layer.innerHTML = '<svg class="rg-trail" aria-hidden="true"><defs><linearGradient id="rg-trail-fade" gradientUnits="userSpaceOnUse"><stop class="rg-trail-a"/><stop class="rg-trail-b" offset=".45"/><stop class="rg-trail-b" offset="1" stop-opacity="0"/></linearGradient></defs><path/><path/><path/></svg>';
  layer.append(el);
  const trail = { box: layer.firstChild, fade: layer.querySelector("linearGradient"), wisps: [...layer.firstChild.querySelectorAll("path")], dots: [] };
  el.addEventListener("animationend", (e) => { if (e.animationName === "rg-glint") el.classList.remove("is-glint"); if (e.animationName === "rg-land") el.classList.remove("is-landing"); });
  const E = {};
  el.querySelectorAll("[data-e]").forEach((n) => { E[n.dataset.e] = n; });
  const strips = [...E.sheet.children].slice(0, SEG).map((n) => ({ n, face: n.children[0], ink: n.children[1], hot: n.children[2] }));
  const turnBox = el.firstChild;
  const attr = (n, k, v) => { const c = n.__c || (n.__c = {}); if (c[k] !== v) { c[k] = v; n.setAttribute(k, v); } };
  const show = (n, on) => attr(n, "display", on ? "inline" : "none");

  /* ═══ The ghost ══════════════════════════════════════════════ */
  const g = {
    x: -300, y: 0, size: 100, lean: 0, vx: 0, tassel: 1, page: 1, sheet: null, now: Object.assign({}, READING), pointer: { x: -1e4, y: -1e4, at: -1e4 }, look: 0, lx: 0, ly: 0,

    /* local drawing units → layer pixels */
    at(x, y) { const u = g.size / 100; return [g.x + (x - 50 + g.now.gx) * u, g.y + (y - 92 + g.now.gy) * u]; },
    proj(p) { return projector({ x: p.bx, y: p.by, tilt: p.tilt, rot: p.brot, scale: p.bscale }); },
    rim(p, side) {
      const a = p.fold * 1.45 + 0.1, r = PAGE_W - 0.5;
      return g.proj(p)(side * cos(a) * r, 7, sin(a) * r + 1.5 * cos(a));
    },
    corner(p) { const s = g.sheet, c = sheetCurve(s, 1 - s.grip / PAGE_H); return g.proj(p)(c[SEG].x, s.grip, c[SEG].z); },
    commitSheet() { if (g.sheet) { if (g.sheet.q > 0.5) g.page += g.sheet.dir * 2; g.sheet = null; } },

    glint() { el.classList.remove("is-glint"); void el.offsetWidth; el.classList.add("is-glint"); },

    /* ── effects: each removes itself; clearFx() ends all of them early ── */
    fx(cls, html, x, y, frames, ms, o) {
      const n = document.createElement("div");
      n.className = "rg-fx " + cls; n.innerHTML = html;
      n.style.left = x + "px"; n.style.top = y + "px";
      layer.append(n);
      if (frames) n.animate(frames, Object.assign({ duration: ms, fill: "both", easing: "ease-out" }, o)).onfinish = () => n.remove();
      return n;
    },
    clearFx() {
      layer.querySelectorAll(".rg-fx").forEach((n) => {
        if (n.dataset.end) return; n.dataset.end = 1;
        const o = getComputedStyle(n).opacity;
        n.animate([{ opacity: o }, { opacity: 0 }], { duration: 180, fill: "forwards" }).onfinish = () => n.remove();
      });
    },
    roomSide() { return g.x > innerWidth - 130 ? -1 : g.x < 130 ? 1 : random() < 0.5 ? -1 : 1; },
    bubble(html, secs, way) {
      if (g.x > innerWidth - 120) way = -1; else if (g.x < 120) way = 1;
      const p = g.at(50 + way * 24, 21), n = g.fx("rg-bubble" + (way < 0 ? " rg-bubble--left" : ""), html, p[0], p[1]);
      if (way < 0) n.style.left = p[0] - n.offsetWidth + "px";
      n.style.top = p[1] - n.offsetHeight + "px"; n.style.transformOrigin = (way < 0 ? "100%" : "0") + " 100%";
      n.animate([{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1.12)", opacity: 1, offset: 0.12 }, { transform: "scale(1)", opacity: 1, offset: 0.2 }, { transform: "scale(1)", opacity: 1, offset: 0.88 }, { transform: "scale(.8) translateY(-4px)", opacity: 0 }], { duration: secs * 1000, fill: "both" }).onfinish = () => n.remove();
      return n;
    },
    prop(cls, html, x, y, secs) {
      const p = g.at(x, y);
      g.fx(cls, html, p[0] - 8, p[1] - 8, [{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1.25)", opacity: 1, offset: 0.18 }, { transform: "scale(1)", opacity: 1, offset: 0.3 }, { transform: "scale(1)", opacity: 1, offset: 0.8 }, { transform: "translateY(-8px)", opacity: 0 }], secs * 1000);
    },
    spark(x, y, n) {
      for (let i = 0; i < n; i++) {
        const a = random() * PI * 2, r = (n > 3 ? rand(14, 30) : rand(4, 12)) * clamp(g.size / 100, 0.6, 1.2);
        g.fx("rg-spark " + pickOne(["", "rg-spark--b", "rg-spark--c"]), "", x - 3, y - 3, [{ transform: "scale(.2)", opacity: 1 }, { transform: `translate(${cos(a) * r * 0.7}px,${sin(a) * r * 0.7}px) scale(1.15) rotate(60deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${cos(a) * r}px,${sin(a) * r - 6}px) scale(.1) rotate(140deg)`, opacity: 0 }], rand(520, 900));
      }
    },
    /* small paper notes and ribbons, up from the head and down again */
    confetti() {
      const u = g.size / 100, p = g.at(50, 16);
      for (let i = 0; i < 12; i++) {
        const x = (i % 2 ? 1 : -1) * rand(8, 56) * u, up = rand(14, 40) * u, r = rand(-220, 220);
        g.fx("rg-confetti rg-confetti--" + "abcd"[i % 4] + (i % 3 ? "" : " rg-confetti--note"), "", p[0] - 2, p[1] - 4, [
          { transform: "translate(0,0) rotate(0deg) scale(.4)", opacity: 0, easing: "ease-out" },
          { transform: `translate(${x * 0.7}px,${-up}px) rotate(${r}deg) scale(1)`, opacity: 1, offset: 0.35, easing: "ease-in" },
          { transform: `translate(${x}px,${rand(12, 40) * u}px) rotate(${r * 2.2}deg) scale(.9)`, opacity: 0 }
        ], rand(1100, 1600), { easing: "linear" });
      }
    },
    zed(i) {
      const p = g.at(74 + i * 2, 24);
      g.fx("rg-z", "z", p[0], p[1] - 8, [{ transform: "scale(.5)", opacity: 0 }, { transform: "translate(5px,-9px) scale(.9)", opacity: 1, offset: 0.3 }, { transform: `translate(${10 + i * 2}px,-22px) scale(${1.15 + i * 0.12})`, opacity: 0 }], 2300);
    },
    glyph(s, i) {
      const from = g.at([28, 30, 70, 72, 27][i], 78), to = g.at([-8, 4, 96, 108, -14][i], [38, 10, 10, 38, 66][i]);
      g.fx("rg-glyph", s.replace(/</g, "&lt;"), from[0] - 6, from[1] - 5, [{ transform: "scale(.2)", opacity: 0 }, { transform: `translate(${(to[0] - from[0]) * 0.55}px,${(to[1] - from[1]) * 0.6}px) scale(1)`, opacity: 1, offset: 0.35 }, { transform: `translate(${to[0] - from[0]}px,${to[1] - from[1]}px) scale(1)`, opacity: 0.95, offset: 0.7 }, { transform: `translate(${to[0] - from[0]}px,${to[1] - from[1] - 7}px) scale(.7)`, opacity: 0 }], 2100, { delay: i * 90, easing: "ease-in-out" });
    },
    tap(x, y) { const p = g.at(x, y); g.fx("rg-tap", "", p[0] - 4, p[1] - 4, [{ transform: "scale(.5)", opacity: 0.9 }, { transform: "translateY(3px) scale(1.15)", opacity: 0 }], 340); },
    terminal(slot) {
      if (!slot) return null;
      const n = g.fx("rg-term", "<div></div><div></div><div></div>", slot.x, slot.y), row = [...n.children];
      n.style.transformOrigin = (slot.way > 0 ? "0" : "100%") + " 100%";
      n.animate([{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.03)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], { duration: 320, fill: "both", easing: "ease-out" });
      return {
        n,
        type(text, count) { count = floor(count); row[0].textContent = text[0].slice(0, count); row[1].textContent = count > text[0].length + 3 ? text[1].slice(0, count - text[0].length - 3) : ""; },
        line(i, s, c) { row[i].textContent = s; row[i].className = c; if (c === "is-ok") row[i].animate([{ transform: "translateX(-6px)", opacity: 0 }, { transform: "none", opacity: 1 }], 260); },
        close() { n.dataset.end = 1; n.animate([{ transform: "none", opacity: 1 }, { transform: "scale(.7)", opacity: 0 }], { duration: 260, fill: "forwards", easing: "ease-in" }).onfinish = () => n.remove(); }
      };
    },
    /* the bug walks along the top of the terminal, or hovers by the book if there is no room for one */
    bug(term, slot) {
      const p = term ? [slot.x + (slot.way > 0 ? 18 : 118), slot.y - 12] : g.at(97, 38), way = slot && slot.way < 0 ? -1 : 1;
      const n = g.fx("rg-bug", BUG, p[0], p[1]);
      n.animate([{ transform: "scale(0)" }, { transform: "scale(1.3)", offset: 0.12 }, { transform: "scale(1)", offset: 0.2 }, { transform: `translateX(${way * 28}px)`, offset: 0.6 }, { transform: `translateX(${way * 10}px)` }], { duration: 2300, fill: "both", easing: "linear" });
      return n;
    },
    centre(n) { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; },
    cast(bug) {
      if (!bug) return;
      const c = g.centre(bug), h = g.at(g.now[c[0] > g.x ? "rx" : "lx"], g.now[c[0] > g.x ? "ry" : "ly"]);
      for (let i = 0; i < 8; i++) {
        const dx = c[0] - h[0], dy = c[1] - h[1], b = rand(-12, 12);
        g.fx("rg-spark " + ["", "rg-spark--b", "rg-spark--c"][i % 3], "", h[0] - 3, h[1] - 3, [{ transform: "scale(.4)", opacity: 1 }, { transform: `translate(${dx * 0.5 + b}px,${dy * 0.5 - 12 + b}px) scale(1.4) rotate(80deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(.6) rotate(180deg)`, opacity: 0.6 }], 330, { delay: i * 22 });
      }
    },
    fixed(bug) {
      if (!bug || !bug.isConnected) return;
      const c = g.centre(bug); bug.remove(); g.spark(c[0], c[1], 8);
      g.fx("rg-ok", CHECK, c[0] - 9, c[1] - 9, [{ transform: "scale(0) rotate(-40deg)", opacity: 0 }, { transform: "scale(1.3) rotate(6deg)", opacity: 1, offset: 0.16 }, { transform: "none", opacity: 1, offset: 0.26 }, { transform: "none", opacity: 1, offset: 0.8 }, { transform: "translateY(-10px)", opacity: 0 }], 1700);
    },

    /* ── on the way home ── */
    ring(x, y, w, ms) { g.fx("rg-ring", "", x - w / 2, y - w * 0.14, [{ transform: "scale(.25)", opacity: 0 }, { transform: "scale(.55)", opacity: 0.95, offset: 0.2 }, { transform: "translateY(5px) scale(1)", opacity: 0 }], ms).style.width = w + "px"; },
    /* light streams from the hem: three ribbons through the last positions, thinning with age */
    drawTrail(on, dim) {
      const u = g.size / 100, LIFE = 0.8, d = trail.dots;
      if (on) { const p = g.at(50, 90); d.unshift({ x: p[0], y: p[1], t: clock }); }
      while (d.length && clock - d[d.length - 1].t > LIFE) d.pop();
      if (d.length < 3) { if (trail.on) { trail.on = false; trail.wisps.forEach((w) => w.setAttribute("d", "")); d.length = 0; } return; }
      trail.on = true;
      const a = d[0], z = d[d.length - 1]; trail.fade.setAttribute("x1", a.x); trail.fade.setAttribute("y1", a.y); trail.fade.setAttribute("x2", z.x); trail.fade.setAttribute("y2", z.y + 0.1);
      trail.box.style.opacity = clamp(1 - (clock - a.t) / LIFE * 1.6, 0, 1) * dim;
      trail.wisps.forEach((w, j) => {
        const L = [], Q = [];
        d.forEach((p, i) => {
          const m = d[min(d.length - 1, i + 1)], n = d[max(0, i - 1)], len = hypot(n.x - m.x, n.y - m.y) || 1, nx = -(n.y - m.y) / len, ny = (n.x - m.x) / len;
          const age = (clock - p.t) / LIFE, off = ((j - 1) * 19 * (1 - age * 0.55) + sin(p.t * 9 + j * 2.1) * 7 * age) * u, wide = (j === 1 ? 6.5 : 4.5) * (1 - age) * u;
          L.push([p.x + nx * (off + wide), p.y + ny * (off + wide)]); Q.push([p.x + nx * (off - wide), p.y + ny * (off - wide)]);
        });
        w.setAttribute("d", poly(L.concat(Q.reverse())));
      });
    },
    air() {
      const u = g.size / 100, side = random() < 0.5 ? -1 : 1, x = g.x + side * rand(16, 62) * u, y = g.y + rand(4, 26) * u, h = rand(9, 20);
      const n = g.fx("rg-air", "", x, y, [{ transform: "translateY(0) scaleY(.3)", opacity: 0 }, { transform: "translateY(" + (-26 * u) + "px) scaleY(1)", opacity: 0.9, offset: 0.35 }, { transform: "translateY(" + (-96 * u) + "px) scaleY(.4)", opacity: 0 }], rand(620, 900), { easing: "linear" });
      n.style.height = h + "px";
    },
    leaf() {
      const u = g.size / 100, p = g.at(50 + rand(-24, 24), 22), w = random() < 0.5 ? -1 : 1, fall = rand(50, 80);
      const at = (k, x, r) => ({ transform: `translate(${x * w * u * 22}px,${k * fall}px) rotate(${r * w}deg) rotateX(${r * 3}deg)`, opacity: k === 0 || k === 1 ? 0 : 0.95 });
      g.fx("rg-leaf", "", p[0], p[1], [at(0, 0, 0), at(0.18, 1, 24), at(0.45, -0.7, -28), at(0.72, 0.9, 22), at(1, 0, -10)], rand(1700, 2300), { easing: "ease-in-out" });
    },
    puff(k) {
      const u = g.size / 100;
      [-1, 1].forEach((s) => [0, 1, 2].slice(0, k).forEach((i) => g.fx("rg-puff", "", g.x + s * 26 * u - 4, g.y - 7, [{ transform: "scale(.3)", opacity: 0.85 }, { transform: `translate(${s * (12 + i * 9) * u}px,${-(3 + i * 4) * u}px) scale(${1.25 - i * 0.2})`, opacity: 0 }], 620 + i * 90)));
    },

    /* a free place beside the ghost for a w × h panel, or null */
    findSlot(w, h) {
      const u = g.size / 100, blocks = obstacles(), top = cfg.top() + 6, out = [];
      [1, -1].forEach((way) => [-84, -70, -96].forEach((dy) => out.push({ way, x: way > 0 ? g.x + 44 * u : g.x - 44 * u - w, y: g.y + dy * u - 8 })));
      return out.find((s) => s.x > 6 && s.x + w < innerWidth - 6 && s.y - 13 > top && s.y + h < cfg.floor() && !hits(blocks, s.x, s.y - 13, s.x + w, s.y + h)) || null;
    }
  };

  /* ── pose → SVG ── */
  function drawHalf(n, sgn, p, P) {
    const a = p.fold * 1.45, th = 1.5, C = (s, off) => [sgn * (cos(a) * s - sin(a) * off), sin(a) * s + cos(a) * off];
    const q = (s, d, off) => { const c = C(s, off); return P(c[0], d, c[1]); }, R = PAGE_W + 0.6;
    const quad = [q(0, -1.3, -th), q(R, -1.3, -th), q(R, PAGE_H + 1.3, -th), q(0, PAGE_H + 1.3, -th)];
    const inside = area(quad) * sgn < 0;                                        /* are the pages facing us? */
    attr(E["cv" + n], "d", poly(quad)); show(E["leaf" + n], inside); show(E["deco" + n], !inside);
    if (!inside) { attr(E["deco" + n], "d", [15.5, 10.5, 5.5].map((d) => "M" + fmt(q(6, d, -th)) + "L" + fmt(q(18, d, -th))).join("")); return; }
    const bend = (i) => { const r = REST[i], k = 1 - 0.75 * p.fold; return [sgn * (cos(a) * r.x - sin(a) * r.z * k), sin(a) * r.x + cos(a) * r.z * k]; };
    const pts = REST.map((r, i) => bend(i));
    const sheetOf = (off, d0, d1) => poly(pts.map((c) => P(c[0], d0, c[1] - off)).concat(pts.slice().reverse().map((c) => P(c[0], d1, c[1] - off))));
    attr(E["stack" + n], "d", sheetOf(1.1, -0.5, PAGE_H)); attr(E["page" + n], "d", sheetOf(0, 0, PAGE_H));
    const back = g.sheet && ((g.sheet.dir > 0) === (sgn > 0));
    const c = pageOf(g.page + (sgn > 0 ? 1 : 0) + (back ? g.sheet.dir * 2 : 0));
    const text = (rows) => rows.map((r) => stroke(r, (s) => { const i = min(SEG - 1, floor(s / PAGE_W * SEG)), t = s / PAGE_W * SEG - i; return P(lerp(pts[i][0], pts[i + 1][0], t), r[0], lerp(pts[i][1], pts[i + 1][1], t)); })).join("");
    attr(E["ink" + n], "d", text(c.ink)); attr(E["hot" + n], "d", text(c.hot));
  }
  const stroke = (r, f) => { let d = "M" + fmt(f(r[1])); for (let s = r[1] + 2.5; s < r[2]; s += 2.5) d += "L" + fmt(f(s)); return d + "L" + fmt(f(r[2])); };

  function drawSheet(P) {
    const s = g.sheet; show(E.sheet, !!s); show(E.shade1, !!s); show(E.shade2, !!s);
    if (!s) return;
    const near = sheetCurve(s, 1), far = sheetCurve(s, 0), N = near.map((p) => P(p.x, 0, p.z)), F = far.map((p) => P(p.x, PAGE_H, p.z));
    const front = pageOf(s.dir > 0 ? g.page + 1 : g.page - 1), rear = pageOf(s.dir > 0 ? g.page + 2 : g.page);
    strips.forEach((k, i) => {
      const quad = [N[i], N[i + 1], F[i + 1], F[i]], up = area(quad) < 0, a = (near[i + 1].a + far[i + 1].a) / 2, u = (i + 0.5) / SEG;
      const rest = light(a) - 0.1 * Math.pow(1 - u, 5), c = paper(rest, !up);
      attr(k.face, "d", poly(quad)); attr(k.face, "fill", c); attr(k.face, "stroke", c);
      const s0 = i * PAGE_W / SEG, s1 = s0 + PAGE_W / SEG, side = up ? front : rear;
      const seg = (rows) => rows.map((r) => {
        const b = max(r[1], s0), e = min(r[2], s1); if (e - b < 0.05) return "";
        const f = r[0] / PAGE_H, pt = (v) => { const t = (v - s0) / (s1 - s0), n = [lerp(N[i][0], N[i + 1][0], t), lerp(N[i][1], N[i + 1][1], t)], m = [lerp(F[i][0], F[i + 1][0], t), lerp(F[i][1], F[i + 1][1], t)]; return [lerp(n[0], m[0], f), lerp(n[1], m[1], f)]; };
        return "M" + fmt(pt(b)) + "L" + fmt(pt(e));
      }).join("");
      /* seen edge-on the lines would smear into a blot, so they thin out */
      const wide = clamp(abs(area(quad)) / 40, 0, 1).toFixed(2);
      attr(k.ink, "d", seg(side.ink)); attr(k.hot, "d", seg(side.hot)); attr(k.ink, "opacity", wide); attr(k.hot, "opacity", wide);
    });
    attr(E.edge, "d", "M" + N.concat(F.slice().reverse()).map(fmt).join("L"));
    /* shadow on the page underneath: longer and softer the higher the sheet */
    const tip = far[SEG], z = max(0, tip.z - restZ(tip.x)), side = tip.x >= 0 ? 1 : -1;
    const cast = (grow) => { const reach = clamp(abs(tip.x) + z * grow, 0, REST[SEG].x), xs = [0, 0.25, 0.5, 0.75, 1].map((t) => t * reach); return poly(xs.map((x) => P(side * x, 0.3, restZ(x) + 0.1)).concat(xs.reverse().map((x) => P(side * x, PAGE_H - 0.3, restZ(x) + 0.1)))); };
    const dark = 0.2 * smooth(0, 5, z) * (1 - 0.45 * smooth(8, 24, z));
    attr(E.shade1, "d", cast(0.12)); attr(E.shade2, "d", cast(0.4)); attr(E.shade1, "opacity", dark.toFixed(3)); attr(E.shade2, "opacity", (dark * 0.6).toFixed(3));
  }

  function draw(p) {
    attr(E.root, "transform", `translate(${p.gx.toFixed(2)} ${p.gy.toFixed(2)}) rotate(${p.rot.toFixed(2)} 50 80)`);
    attr(E.root, "opacity", clamp(p.alpha, 0, 1).toFixed(3));
    attr(E.body, "transform", `translate(50 93) scale(${p.sx.toFixed(3)} ${p.sy.toFixed(3)}) translate(-50 -93)`);
    attr(E.shape, "d", bodyPath(clamp(p.morph, 0, 1), clock));
    /* yaw: turning on the spot, the face slides round and is gone while its back is to us */
    const round = cos(p.yaw), happy = smooth(0.5, 1, p.happy);
    show(E.face, round > 0.03);
    attr(E.face, "transform", `translate(${p.fx.toFixed(2)} ${p.fy.toFixed(2)}) rotate(${p.fr.toFixed(2)} 50 52) translate(${(50 + FACE_SWING * sin(p.yaw)).toFixed(2)} 0) scale(${max(0, round).toFixed(3)} 1) translate(-50 0)`);
    const lid = clamp(p.lid, 0, 1), px = clamp(p.px, -4, 4), py = clamp(p.py, -3.6, 3.6);
    ["eyeL", "eyeR"].forEach((k, i) => attr(E[k], "transform", `translate(${((i ? 61 : 39) + px).toFixed(2)} ${(47 + py).toFixed(2)}) scale(${p.eye.toFixed(3)} ${(p.eye * (1 - 0.94 * lid)).toFixed(3)}) translate(${i ? -61 : -39} -47)`));
    const open = ((1 - smooth(0.9, 1, lid)) * (1 - happy)).toFixed(2);
    attr(E.shut, "opacity", (smooth(0.86, 1, lid) * (1 - happy)).toFixed(2)); attr(E.eyeL, "opacity", open); attr(E.eyeR, "opacity", open);
    attr(E.smiling, "opacity", happy.toFixed(2));
    attr(E.glow, "opacity", clamp(p.glow, 0, 1).toFixed(2));
    attr(E.glasses, "transform", `translate(0 ${p.gly.toFixed(2)}) rotate(${p.glr.toFixed(2)} 50 47)`);
    const m = max(0, p.mouth); attr(E.smile, "opacity", (1 - smooth(0.05, 0.3, m)).toFixed(2)); attr(E.mouth, "opacity", smooth(0.05, 0.25, m).toFixed(2));
    attr(E.mouth, "transform", `translate(50 61) scale(${lerp(0.6, 1, min(1, m)).toFixed(2)} ${m.toFixed(2)}) translate(-50 -61)`);
    attr(E.ground, "opacity", (0.16 * smooth(0.5, 4, -p.gy) * (mode === "sit" && seat && seat.el ? 1 : 0)).toFixed(3));

    const P = g.proj(p), key = [p.bx, p.by, p.tilt, p.brot, p.bscale, p.fold].map((v) => v.toFixed(3)).join() + g.page;
    if (key !== draw.key || g.sheet || draw.sheet) { draw.key = key; draw.sheet = !!g.sheet; drawHalf("L", -1, p, P); drawHalf("R", 1, p, P); drawSheet(P); }

    const hand = (n, side) => {
      const r = g.rim(p, side), w = clamp(p[n + "w"], 0, 1), x = lerp(r[0], p[n + "x"], w), y = lerp(r[1], p[n + "y"], w);
      const sx = 50 + side * 25 * p.sx, sy = 93 + (69 - 93) * p.sy, far = hypot(x - sx, y - sy);
      const d = `M${sx.toFixed(2)} ${sy.toFixed(2)}Q${(lerp(sx, x, 0.45) + side * min(6, far * 0.22)).toFixed(2)} ${(lerp(sy, y, 0.5) + min(5, far * 0.18)).toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)}`;
      attr(E[n + "o"], "d", d); attr(E[n + "i"], "d", d); return [x, y];
    };
    hand("l", -1); const rh = hand("r", 1);

    /* the tassel that makes the book a mortarboard: from the middle of the cover, over one edge */
    const cap = clamp(p.cap, 0, 1); show(E.tassel, cap > 0.01);
    const lines = (1 - cap).toFixed(2); attr(E.decoL, "opacity", lines); attr(E.decoR, "opacity", lines);   /* worn, the cover is a plain board */
    if (cap > 0.01) {
      const s = g.tassel, a = p.fold * 1.45 + 0.1, R = PAGE_W * 0.86, th = 2;
      const top = P(0, PAGE_H / 2, -th), rim = P(s * (cos(a) * R + sin(a) * th), PAGE_H / 2, sin(a) * R - cos(a) * th);
      const x = rim[0] + sin(clock * 3.2) * 1.5 - sin(p.yaw) * 5, y = rim[1] + 11 * cap;
      attr(E.cord, "d", `M${fmt(top)}L${fmt(rim)}Q${rim[0].toFixed(2)} ${(rim[1] + 5 * cap).toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)}`);
      attr(E.tuft, "d", `M${x.toFixed(2)} ${y.toFixed(2)}l-2.4 5.4h4.8z`);
      attr(E.knob, "cx", top[0].toFixed(2)); attr(E.knob, "cy", top[1].toFixed(2));
      attr(E.tassel, "opacity", cap.toFixed(2));
    }

    const lens = clamp(p.lens, 0, 1); show(E.lens, lens > 0.01);
    if (lens > 0.01) {
      const cx = rh[0] - 11, cy = rh[1] - 13, zoom = `scale(1.9) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`;
      attr(E.lens, "transform", `translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${lens.toFixed(2)})`);
      attr(E.lensInk, "d", E.inkL.getAttribute("d") + E.inkR.getAttribute("d")); attr(E.lensHot, "d", E.hotL.getAttribute("d") + E.hotR.getAttribute("d"));
      attr(E.lensInk, "transform", zoom); attr(E.lensHot, "transform", zoom); E.lensInk.style.strokeWidth = 1; E.lensHot.style.strokeWidth = 1.1;
    }
  }

  /* ═══ State machine ══════════════════════════════════════════ */
  let clock = 0, state = "read", t0 = 0, args = {}, fired = 0, offset = {}, offAt = -9, offFor = 0.4;
  let brain = makeBrain(0);

  function target(t) {
    const p = Object.assign({}, READING), a = ACT[state];
    if (state === "fly") for (const k in FLYING) p[k] += FLYING[k];
    if ((state === "lift" || state === "drift") && flight && flight.now) { const add = returnPose(state, flight.now, clamp((flight.to()[0] - g.x) / 120, -1, 1)); for (const k in add) p[k] += add[k]; }
    if (state === "throw" && flight && flight.now) {
      const add = throwPose(flight, flight.now); for (const k in add) p[k] += add[k];
      if (flight.bump) {                                 /* a soft squash against the edge it met */
        const b = sin(PI * clamp((clock - flight.bump.at) / 0.24, 0, 1)), wall = flight.bump.wall === "l" || flight.bump.wall === "r";
        p.sx += b * (wall ? -0.18 : 0.1); p.sy += b * (wall ? 0.1 : -0.18);
      }
    }
    if (a) {
      for (const k in a.keys || {}) p[k] += track(a.keys[k], t);
      if (a.live) a.live(g, t, p, args);
    }
    /* eyes move along a line in small jumps, then back for the next one */
    if (mode === "sit" && seat && !seat.el) { p.morph += 1; p.gy += sin(clock * 1.9) * 1.8; p.rot += sin(clock * 1.1) * 1.4; }   /* no card below: hover */
    const line = clock / 2.7, f = line - floor(line), steps = 5, k = f * (steps + 0.8), hop = min(steps, floor(k) + smooth(0.55, 1, k - floor(k)));
    p.px += clamp(p.scan, 0, 1) * lerp(-2.3, 2.3, f > 0.93 ? 1 - smooth(0.93, 1, f) : hop / steps);
    p.py += clamp(p.scan, 0, 1) * (floor(line) % 4) * 0.22;
    return p;
  }

  const wrap = (v, turn) => v - turn * Math.round(v / turn);
  function enter(name, o) {
    const was = Object.assign({}, g.now), old = state;
    was.rot = wrap(was.rot, 360); was.brot = wrap(was.brot, PI * 2); was.yaw = wrap(was.yaw, PI * 2);   /* a spin cut short never unwinds */
    if (g.sheet && !g.sheet.loose && name !== "turn") g.sheet.loose = true;      /* let go mid-turn: the page falls by itself */
    if (old !== name && ACT[old] && name !== "read") g.clearFx();
    state = name; t0 = clock; fired = 0;
    const a = ACT[name];
    args = a && a.setup ? a.setup(g, o || {}) : {};
    if (a) args.total = args.total || a.dur;
    const to = target(0);
    offset = {}; for (const k in to) offset[k] = was[k] - to[k];
    offAt = clock; offFor = name === "throw" ? 0.18 : name === "fly" ? 0.35 : name === "read" && !ACT[old] ? 0.55 : 0.4;
    el.dataset.state = name;
  }

  function live(dt) {
    let t = clock - t0;
    const a = ACT[state];
    if (a) {
      while (a.on && fired < a.on.length && t >= a.on[fired][0]) a.on[fired++][1](g, args);
      if (t >= args.total) { if (state === "turn") g.commitSheet(); enter("read"); t = 0; }
    } else if (state === "read" && mode === "sit") {
      const next = brain.tick(dt, clock, clock - calmAt);
      if (next && !(g.sheet)) { brain.mark(next, clock); enter(next); t = 0; }
    }
    if (g.sheet && g.sheet.loose) {
      const s = g.sheet, end = s.q > 0.3 ? 1 : 0, rate = dt / 0.38;
      s.peel = max(0, s.peel - rate * 2); s.air *= 0.8;
      s.q = end ? min(1, s.q + rate) : max(0, s.q - rate);
      if (s.q === end && s.peel === 0) g.commitSheet();
    }
    const p = target(t), left = 1 - clamp((clock - offAt) / offFor, 0, 1), k = left * left * (3 - 2 * left);
    if (k > 0) for (const n in offset) p[n] += offset[n] * k;

    /* glance at a cursor that is close and moving */
    const cx = g.x, cy = g.y - g.size * 0.42, dx = g.pointer.x - cx, dy = g.pointer.y - cy, far = hypot(dx, dy);
    const want = (state === "read" || state === "fly") && mode === "sit" && far < g.size * 2.6 && clock - g.pointer.at < 2.4 ? 1 : 0;
    g.look += (want - g.look) * min(1, dt * 7);
    if (far > 1 && want) { g.lx += (clamp(dx / 60, -1, 1) - g.lx) * min(1, dt * 9); g.ly += (clamp(dy / 60, -1, 1) - g.ly) * min(1, dt * 9); }
    if (g.look > 0.002) {
      p.px = lerp(p.px, g.lx * 3.4, g.look); p.py = lerp(p.py, g.ly * 3, g.look);
      p.fx += g.lx * 1.6 * g.look; p.fy += g.ly * 1.1 * g.look; p.fr += g.lx * 2.5 * g.look;
    }
    const tilt = g.look > 0.002 ? `perspective(420px) rotateY(${(g.lx * 9 * g.look).toFixed(1)}deg) rotateX(${(-g.ly * 5 * g.look).toFixed(1)}deg)` : "";
    if (turnBox.style.transform !== tilt) turnBox.style.transform = tilt;
    g.now = p;
    draw(p);
  }

  /* ═══ Seats ══════════════════════════════════════════════════
     A seat is only used if no text, link, control or picture is behind
     the ghost there.                                               */
  const SOLID = "a,button,input,textarea,select,img,video,iframe,canvas,[role=button],[role=tab]";
  function obstacles() {
    const out = [], H = innerHeight, W = innerWidth, range = document.createRange();
    const add = (r) => { if (r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W) out.push([r.left - 3, r.top - 1, r.right + 3, r.bottom + 1]); };
    document.querySelectorAll(cfg.scope).forEach((root) => {
      const r = root.getBoundingClientRect(); if (r.bottom < 0 || r.top > H || !r.width) return;
      if (root.matches(SOLID)) add(r);
      root.querySelectorAll(SOLID).forEach((n) => { if (getComputedStyle(n).visibility !== "hidden") add(n.getBoundingClientRect()); });
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const n = walk.currentNode; if (!n.data.trim()) continue;
        const b = n.parentElement.getBoundingClientRect(); if (b.bottom < 0 || b.top > H || b.width < 2) continue;
        if (getComputedStyle(n.parentElement).visibility === "hidden") continue;
        range.selectNodeContents(n); for (const q of range.getClientRects()) add(q);
      }
    });
    return out;
  }
  const hits = (list, l, t, r, b) => list.some((o) => o[0] < r && o[2] > l && o[1] < b && o[3] > t);
  const free = (list, x, y, s) => y - s * 0.78 > cfg.top() + 4 && x - s * 0.37 > 2 && x + s * 0.37 < innerWidth - 2 && !hits(list, x - s * 0.37, y - s * 0.76, x + s * 0.37, y - 2);

  let mode = "away", seat = null, recent = [], flight = null, side = -1, scrolled = 0, lastY = scrollY, quietAt = 0, calmAt = 0, drag = null, home = null, checkAt = 0, wake = 0, joy = 0, blocked = 0;

  function findSeat(near) {
    const list = obstacles(), low = cfg.floor() - 12, sizes = cfg.sizes(), found = [];
    document.querySelectorAll(cfg.perches).forEach((n) => {
      const r = n.getBoundingClientRect();
      if (r.width < 50 || r.top < cfg.top() + 40 || r.top > low || r.right < 40 || r.left > innerWidth - 40) return;
      if (n.checkVisibility && !n.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return;
      for (const s of sizes) {
        const spots = [], l = max(r.left, 0) + s * 0.4, e = min(r.right, innerWidth) - s * 0.4, count = max(1, floor((e - l) / (s * 0.45)));
        for (let i = 0; i <= count; i++) { const x = e > l ? lerp(l, e, i / count) : (r.left + r.right) / 2; if (free(list, x, r.top, s)) spots.push({ el: n, u: (x - r.left) / r.width, x, y: r.top, size: s }); if (e <= l) break; }
        if (spots.length) { found.push(...spots); break; }
      }
    });
    if (found.length) {
      if (near) return found.sort((a, b) => hypot(a.x - near.x, a.y - near.y) - hypot(b.x - near.x, b.y - near.y))[0];
      const fresh = found.filter((f) => !recent.includes(f.el)), pool = fresh.length ? fresh : found, own = pickOne([...new Set(pool.map((f) => f.el))]);
      return pickOne(pool.filter((f) => f.el === own));
    }
    /* nothing to sit on: it is a ghost, so it can read in mid-air where the page is empty */
    const boxes = list.concat([...document.querySelectorAll(cfg.avoid)].map((n) => { const b = n.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }));
    for (const [blocks, s] of sizes.map((v) => [boxes, v]).concat(sizes.map((v) => [list, v]))) {
      const air = [];
      for (let y = low - 20; y > cfg.top() + s; y -= 26) for (let x = innerWidth - s * 0.5; x > s * 0.5; x -= 34) if (free(blocks, x, y, s * 1.12)) air.push({ el: null, x, y, size: s });
      if (air.length) return near ? air.sort((a, b) => hypot(a.x - near.x, a.y - near.y) - hypot(b.x - near.x, b.y - near.y))[0] : pickOne(air);
    }
    return null;
  }
  function seatPoint(s) { if (!s.el) return [s.x, s.y]; const r = s.el.getBoundingClientRect(); return [r.left + s.u * r.width, r.top + 1]; }

  /* ═══ Travel ═════════════════════════════════════════════════ */
  function resize(s) { if (g.size !== s || !el.style.width) { g.size = s; el.style.width = s + "px"; } }
  const wing = () => [side > 0 ? innerWidth + g.size * 0.7 : -g.size * 0.7, innerHeight * 0.78];

  function flyTo(to, secs, o) {
    flight = { x: g.x, y: g.y, s0: g.size, s1: o.size || g.size, to, at: clock, dur: secs, way: o.way || side, lift: o.lift || 0, end: o.end };
    el.classList.remove("is-sat", "is-landing"); enter("fly");
  }
  function stepFlight() {
    if (flight.kind) { if (flight.kind === "throw") stepThrow(); else stepReturn(); return; }
    const f = flight, q = min(1, (clock - f.at) / f.dur), e = easeIO(q), w = 1 - e, T = f.to(), dx = T[0] - f.x;
    const x1 = f.x + dx * 0.15 + f.way * 46, y1 = f.y + (T[1] - f.y) * 0.55, x2 = T[0] - (dx > 0 ? 1 : -1) * min(60, abs(dx) * 0.3), y2 = T[1] - f.lift, c = 3 * w * w * e, d = 3 * w * e * e;
    g.x = w * w * w * f.x + c * x1 + d * x2 + e * e * e * T[0] + sin(q * PI * 3) * 22 * sin(q * PI);
    g.y = w * w * w * f.y + c * y1 + d * y2 + e * e * e * T[1];
    if (f.s0 !== f.s1) resize(lerp(f.s0, f.s1, smooth(0, 0.6, q)));
    if (q >= 1) { flight = null; g.x = T[0]; g.y = T[1]; f.end(); }
  }
  function goHome(s) {
    const T = seatPoint(s), plan = planReturn(g.x, g.y, T[0], T[1], g.size);
    seat = s; mode = "rise"; el.hidden = false;
    if (plan.kind === "fly") { flyTo(() => seatPoint(seat), plan.dur, { size: s.size, lift: 14, way: T[0] > g.x ? 1 : -1, end: sit }); run(); return; }
    flight = Object.assign(plan, { x: g.x, y: g.y, s0: g.size, s1: s.size, to: () => seatPoint(seat), at: clock, next: 0, tick: 0, end: sit });
    flight.now = returnPoint(flight, 0, T[0], T[1], g.size);
    el.classList.remove("is-sat", "is-landing"); trail.dots.length = 0; enter(plan.kind); run();
  }
  function stepReturn() {
    const f = flight, t = clock - f.at, T = f.to(), n = f.now = returnPoint(f, t, T[0], T[1], g.size);
    g.x = n.x; g.y = n.y;
    if (f.s0 !== f.s1) resize(lerp(f.s0, f.s1, smooth(0, 0.5, n.q)));
    const u = g.size / 100;
    if (f.kind === "lift") {
      if (t > f.hold * 0.72 && !f.off) { f.off = true; const p = g.at(50, 93); g.ring(p[0], p[1], 92 * u, 700); g.ring(p[0], p[1], 58 * u, 520); g.spark(p[0], p[1], 5); }   /* push off */
      if (n.q > 0.06 && n.q < 0.8 && t > f.next) { f.next = t + 0.3; const p = g.at(50, 97); g.ring(p[0], p[1], (56 - 18 * n.q) * u, 760); }
      if (n.q > 0.04 && n.q < 0.84 && t > f.tick) { f.tick = t + 0.13; const p = g.at(rand(30, 70), 98); g.spark(p[0], p[1], 1); }
    } else {
      if (t > f.hold * 0.6 && !f.off) { f.off = true; g.leaf(); g.leaf(); }                              /* the book snaps open overhead, two loose notes slip out */
      if (n.q > 0.03 && n.q < 0.86 && t > f.tick) { f.tick = t + 0.075; g.air(); }
      if (n.q > 0.35 && !f.more) { f.more = true; g.leaf(); }
    }
    if (n.q >= 1) { flight = null; g.x = T[0]; g.y = T[1]; g.puff(f.kind === "drift" ? 3 : 2); f.end(); }
  }
  /* thrown: it sails on, then makes its own way home */
  function toss(plan) {
    mode = "rise"; seat = null; el.hidden = false;
    flight = Object.assign(plan, { at: clock, tick: 0, now: throwPoint(plan, 0) });
    el.classList.remove("is-sat", "is-landing"); trail.dots.length = 0; enter("throw"); run();
  }
  function stepThrow() {
    const f = flight, t = clock - f.at, n = f.now = throwPoint(f, t), u = g.size / 100;
    g.x = n.x; g.y = n.y;
    if (f.power > 0.25 && n.q < 0.5 && t > f.tick) {                                    /* sparks left behind it */
      f.tick = t + 0.07;
      const far = hypot(f.dx, f.dy), p = g.at(50, 58);
      g.spark(p[0] - f.dx / far * 34 * u, p[1] - f.dy / far * 34 * u, 1);
    }
    if (f.spin && !f.notes && n.q > 0.12) { f.notes = true; g.leaf(); g.leaf(); }       /* two loose notes slip out */
    if (n.hit && !f.bump) {
      const wall = n.hit[0];
      f.bump = { at: clock, wall };
      g.spark(g.x + (wall === "r" ? 0.4 : wall === "l" ? -0.4 : 0) * g.size, g.y - (wall === "t" ? 0.78 : wall === "b" ? 0 : 0.42) * g.size, 5);
    }
    if (n.q >= 1) { flight = null; trail.dots.length = 0; comeBack(); }
  }
  function sit() {
    mode = "sit"; checkAt = clock; blocked = 0; calmAt = max(calmAt, clock - 12);
    el.classList.add("is-sat"); if (seat.el) el.classList.add("is-landing");
    enter("read");
  }
  function settle() {
    seat = findSeat();
    if (!seat) { mode = "away"; park(4000); return; }
    if (seat.el) recent = [seat.el].concat(recent.filter((n) => n !== seat.el)).slice(0, 3);
    el.hidden = false;
    if (still) { resize(seat.size); [g.x, g.y] = seatPoint(seat); mode = "sit"; place(); live(0); el.animate([{ opacity: 0 }, { opacity: 1 }], 200); return; }
    if (mode === "away") { side = seat.x > innerWidth / 2 ? 1 : -1; const w = wing(); g.x = w[0]; g.y = max(w[1], min(innerHeight + g.size, seat.y + 160)); }
    mode = "rise";
    flyTo(() => seatPoint(seat), 2.4, { size: seat.size, lift: 30, end: sit });
    run();
  }
  /* after a drop: the same seat as before, or the nearest free one if that has gone */
  function comeBack() {
    let s = home;
    if (s) {
      const gone = s.el && (!s.el.isConnected || !s.el.getBoundingClientRect().width), p = gone ? null : seatPoint(s);
      if (gone || p[1] > cfg.floor() || !free(obstacles(), p[0], p[1] - 3, s.size * 0.9)) s = null;
    }
    s = s || findSeat({ x: g.x, y: g.y });
    if (s) goHome(s); else leave();
  }
  function leave() {
    if (still) { mode = "away"; seat = null; el.hidden = true; park(700); return; }
    mode = "away"; seat = null; home = null; joy = 0;
    side = g.x > innerWidth / 2 ? 1 : -1;
    flyTo(wing, 0.95, { end: () => { el.hidden = true; g.commitSheet(); } });
    run();
  }
  /* nothing on screen: no frames run, one timer waits for the page to be still */
  function park(ms) { clearTimeout(wake); wake = setTimeout(ready, ms); }
  function ready() {
    if (document.documentElement.hasAttribute("data-intro")) { park(400); return; }   /* the opening intro is on */
    if (off || document.hidden || mode !== "away" || flight || drag) { if (mode === "away" && !off && !document.hidden) park(300); return; }
    if (performance.now() - quietAt < 650) { park(650); return; }
    settle();
  }

  function place() {
    const u = g.size / 100, v = g.x - (place.x ?? g.x); place.x = g.x;
    g.vx += (v - g.vx) * 0.18; g.lean += ((state === "fly" || state === "lift" ? clamp(g.vx * 0.9, -12, 12) : 0) - g.lean) * 0.15;
    let hop = 0; if (joy) { const q = (clock - joy) / 0.62; if (q >= 1) joy = 0; else hop = sin(q * PI) * g.size * 0.26; }
    const stay = hop ? `translateY(${hop.toFixed(1)}px)` : "";                          /* the grab area stays put, for a second tap */
    if (E.hit.style.transform !== stay) E.hit.style.transform = stay;
    el.style.transform = `translate(${(g.x - 50 * u).toFixed(1)}px,${(g.y - 92 * u - hop).toFixed(1)}px) rotate(${g.lean.toFixed(1)}deg)`;
  }

  let raf = 0, last = 0, off = false;
  function run() { if (!raf && !still && !off && !document.hidden && !el.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(n) {
    raf = 0;
    const dt = min(0.05, max(0, (n - last) / 1000)); last = n; clock += dt;
    if (drag && drag.far) { /* the pointer moves it */ }
    else if (flight) stepFlight();
    else if (mode === "sit") {
      const p = seatPoint(seat); g.x = p[0]; g.y = p[1];
      const gone = seat.el && (!seat.el.isConnected || !seat.el.offsetParent);
      if (gone || g.y < cfg.top() + 10 || g.y > innerHeight + g.size) leave();
      else if (clock - checkAt > 1.5) { checkAt = clock; blocked = free(obstacles(), g.x, g.y - 3, g.size * 0.9) ? 0 : blocked + 1; if (blocked > 1) leave(); }   /* the page changed under it */
    }
    live(dt); place();
    const thrown = !!flight && flight.kind === "throw";
    g.drawTrail(thrown ? flight.power > 0.3 && flight.now.q < 0.45 : !!flight && flight.kind === "lift" && flight.now.h >= 0.7 && flight.now.q < 0.97,
      thrown ? 1 - smooth(0.5, 0.88, flight.now.q) : 1);                                 /* a throw's light is gone before it turns for home */
    if (mode === "away" && !flight) { el.hidden = true; park(max(0, 700 - (performance.now() - quietAt))); return; }
    run();
  }

  /* ═══ Input ══════════════════════════════════════════════════ */
  function onScroll() {
    const dy = abs(scrollY - lastY), t = performance.now(); lastY = scrollY;
    if (t - quietAt > 260) scrolled = 0;
    scrolled += dy; quietAt = t; calmAt = clock;
    if (scrolled > 24 && (mode === "sit" || mode === "rise") && !drag) leave();
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") { g.pointer.x = e.clientX; g.pointer.y = e.clientY; g.pointer.at = clock; if (hypot(e.clientX - g.x, e.clientY - g.y) < 400) calmAt = clock; } }, { passive: true });
  let lastW = innerWidth;
  addEventListener("resize", () => { quietAt = performance.now(); if (innerWidth !== lastW) { lastW = innerWidth; if (mode !== "away") leave(); } });   /* height alone changes when a phone hides its address bar */
  /* without motion no frames run, so look again after a click has opened or moved something */
  document.addEventListener("click", () => { if (still && mode === "sit") setTimeout(() => { if (mode === "sit" && !free(obstacles(), g.x, seatPoint(seat)[1] - 3, g.size * 0.9)) leave(); }, 500); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; clearTimeout(wake); layer.getAnimations({ subtree: true }).forEach((a) => a.playState === "running" && a.pause()); }
    else { layer.getAnimations({ subtree: true }).forEach((a) => a.playState === "paused" && a.play()); if (el.hidden) park(700); else run(); }
  });

  E.hit.addEventListener("touchstart", (e) => { if (!still && e.cancelable) e.preventDefault(); }, { passive: false });   /* a finger on the ghost drags it, not the page */
  const sample = (e) => ({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  function grab() {
    drag.far = true; home = seat || home; flight = null; mode = "drag"; seat = null; tapAt = null;
    el.classList.remove("is-sat", "is-landing"); el.classList.add("is-drag"); enter("fly");
  }
  E.hit.addEventListener("pointerdown", (e) => {
    if (e.button || still || mode === "away") return;
    e.preventDefault(); E.hit.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, dx: g.x - e.clientX, dy: g.y - e.clientY, far: false, path: [sample(e)] };
    if (flight && flight.kind === "throw") grab();                                      /* caught in mid-air */
  });
  E.hit.addEventListener("pointermove", (e) => {
    if (!drag) return;
    drag.path.push(sample(e)); if (drag.path.length > 12) drag.path.shift();
    if (!drag.far && hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) grab();
    if (drag.far) { g.x = e.clientX + drag.dx; g.y = e.clientY + drag.dy; }
  });
  /* one tap: a little hop. A second one soon after, close by: the encore. */
  let tapAt = null;
  function tap(e) {
    if (state === "encore") return;
    const again = tapAt && e.timeStamp - tapAt.t < 450 && hypot(e.clientX - tapAt.x, e.clientY - tapAt.y) < 26;
    tapAt = again ? null : { t: e.timeStamp, x: e.clientX, y: e.clientY };
    if (!again) { if (!joy) joy = clock; return; }
    const hop = joy ? sin(clamp((clock - joy) / 0.62, 0, 1) * PI) * g.size * 0.26 : 0;
    joy = 0; g.commitSheet(); brain.mark("encore", clock); enter("encore");
    offset.gy -= hop / (g.size / 100);                                                  /* down from the hop without a jump */
  }
  function drop(e) {
    if (!drag) return;
    const { far, path } = drag, cancelled = e.type === "pointercancel";
    drag = null; el.classList.remove("is-drag"); quietAt = performance.now();
    if (!far) { if (!cancelled && mode === "sit") tap(e); return; }
    const v = fling(path, e.timeStamp), s = g.size;
    const plan = !cancelled && planThrow(g.x, g.y, v.vx, v.vy, s, { l: s * 0.45, t: cfg.top() + s * 0.85, r: innerWidth - s * 0.45, b: cfg.floor() - 8 });
    if (plan) toss(plan); else comeBack();
  }
  E.hit.addEventListener("pointerup", drop);
  E.hit.addEventListener("pointercancel", drop);

  /* ═══ Pause control (keyboard and screen reader) ═════════════ */
  const KEY = "reading-ghost", btn = document.createElement("button");
  btn.type = "button"; btn.className = "rg-toggle";
  function setOff(v) {
    off = v; btn.textContent = v ? "Show the reading ghost" : "Hide the reading ghost";
    if (v) { cancelAnimationFrame(raf); raf = 0; clearTimeout(wake); g.clearFx(); trail.dots.length = 0; trail.wisps.forEach((w) => w.setAttribute("d", "")); flight = null; seat = null; mode = "away"; g.sheet = null; el.hidden = true; }
    else park(500);
  }
  btn.addEventListener("click", () => { setOff(!off); try { localStorage.setItem(KEY, off ? "off" : "on"); } catch (e) { /* private mode */ } });
  reduceMq.addEventListener("change", () => { still = reduceMq.matches; g.clearFx(); g.sheet = null; flight = null; state = "read"; offset = {}; mode = "away"; el.hidden = true; if (!off) park(300); });

  window.ReadingGhost = {
    states: Object.keys(ACT),
    get state() { return mode === "sit" ? state : mode === "rise" && flight && flight.kind || mode; },
    play(name, o) { if (still || off || mode !== "sit" || !ACT[name]) return false; if (g.sheet) g.commitSheet(); brain.mark(name, clock); enter(name, o); return true; }
  };
  /* For the opening intro (controller/site-intro.js), whose ghost lands where this one will read. */
  window.ReadingGhost.seatNear = (p) => (off || still || mode !== "away" ? null : findSeat(p));
  window.ReadingGhost.takeSeat = (s) => {
    if (off || still || mode !== "away" || flight || document.hidden) return false;
    clearTimeout(wake); seat = s; if (s.el) recent = [s.el];
    resize(s.size); [g.x, g.y] = seatPoint(s); el.hidden = false;
    sit(); live(0); place(); run();
    return true;
  };
  window.ReadingGhost.debug = { g, get seat() { return seat; }, get clock() { return clock; }, brain: () => brain, get running() { return !!raf; }, obstacles, free, findSeat };

  document.body.append(btn, layer);
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
  quietAt = performance.now();
  setOff(saved === "off");
  if (!off) park(1300);                                                         /* after the hero entrance */
})();

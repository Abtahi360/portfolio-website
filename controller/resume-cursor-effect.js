(function () {
  const defaultConfig = {
    effectType: "particles",
    colors: ["#22d3ee", "#2563eb"],
    particleCount: 140,
    particleSize: { min: 2, max: 6 },
    lifeSpan: 900,
    trailLength: 0.25,
    blendMode: "lighter",
    // Light theme: a tapered "ink comet" trail + click ripple, drawn with normal
    // blending. The dark-theme particles use additive blending ("lighter" +
    // CSS screen), which turns white on a light page and disappears.
    light: {
      headColor: "#1E40AF",   // deep blue at the cursor
      tailColor: "#7C3AED",   // violet at the end of the tail
      rippleColor: "#2563EB",
      trailLife: 420,         // ms a trail point stays visible
      maxWidth: 6,            // px at the head
      minWidth: 0.8,          // px at the tail
      maxPoints: 40,
      rippleLife: 650,        // ms
      rippleRadius: 26        // px
    }
  };

  const userConfig = window.CURSOR_EFFECT_CONFIG || {};
  const config = {
    ...defaultConfig,
    ...userConfig,
    particleSize: {
      ...defaultConfig.particleSize,
      ...(userConfig.particleSize || {})
    },
    light: {
      ...defaultConfig.light,
      ...(userConfig.light || {})
    }
  };

  // ---- Light-theme state ----
  let trailPoints = [];   // { x, y, t }
  let ripples = [];       // { x, y, t }

  function isLightTheme() {
    return document.documentElement.getAttribute("data-theme") !== "dark";
  }

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function mixRgb(a, b, k) {
    return (
      "rgb(" +
      Math.round(a.r + (b.r - a.r) * k) + "," +
      Math.round(a.g + (b.g - a.g) * k) + "," +
      Math.round(a.b + (b.b - a.b) * k) + ")"
    );
  }

  const lightHead = hexToRgb(config.light.headColor);
  const lightTail = hexToRgb(config.light.tailColor);

  function addTrailPoint(x, y) {
    const last = trailPoints[trailPoints.length - 1];
    if (last && Math.abs(last.x - x) < 1 && Math.abs(last.y - y) < 1) return;
    trailPoints.push({ x, y, t: performance.now() });
    if (trailPoints.length > config.light.maxPoints) trailPoints.shift();
  }

  function drawLight(now) {
    const L = config.light;
    ctx.globalCompositeOperation = "source-over";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // drop expired points
    while (trailPoints.length && now - trailPoints[0].t > L.trailLife) {
      trailPoints.shift();
    }

    // Tapered trail drawn as ONE filled ribbon (no overlapping strokes, so no
    // darker beads at the joints): thin violet tail -> rounded blue head.
    const n = trailPoints.length;
    if (n > 1) {
      const left = [];
      const right = [];
      let headHalf = 0;
      let headAngle = 0;
      for (let i = 0; i < n; i++) {
        const p = trailPoints[i];
        const a = trailPoints[Math.max(i - 1, 0)];
        const b = trailPoints[Math.min(i + 1, n - 1)];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len; dy /= len;
        const age = Math.min((now - p.t) / L.trailLife, 1);   // 0 new .. 1 old
        const pos = i / (n - 1);                               // 0 tail .. 1 head
        const k = pos * (1 - age);
        const half = (L.minWidth + (L.maxWidth - L.minWidth) * k) / 2;
        const nx = -dy * half;
        const ny = dx * half;
        left.push(p.x + nx, p.y + ny);
        right.push(p.x - nx, p.y - ny);
        if (i === n - 1) { headHalf = half; headAngle = Math.atan2(dx, -dy); }
      }
      const tail = trailPoints[0];
      const head = trailPoints[n - 1];
      const headFade = 1 - Math.min((now - head.t) / L.trailLife, 1);
      if (headFade > 0.01) {
        ctx.beginPath();
        ctx.moveTo(left[0], left[1]);
        for (let i = 2; i < left.length; i += 2) ctx.lineTo(left[i], left[i + 1]);
        // rounded nib at the head
        ctx.arc(head.x, head.y, headHalf, headAngle, headAngle + Math.PI, true);
        for (let i = right.length - 2; i >= 0; i -= 2) ctx.lineTo(right[i], right[i + 1]);
        ctx.closePath();
        const chord = Math.hypot(head.x - tail.x, head.y - tail.y);
        const headA = 0.95 * headFade;
        if (chord > 2) {
          const g = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
          g.addColorStop(0, "rgba(" + lightTail.r + "," + lightTail.g + "," + lightTail.b + ",0)");
          g.addColorStop(0.45, "rgba(" + lightTail.r + "," + lightTail.g + "," + lightTail.b + "," + (headA * 0.7).toFixed(3) + ")");
          g.addColorStop(1, "rgba(" + lightHead.r + "," + lightHead.g + "," + lightHead.b + "," + headA.toFixed(3) + ")");
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = mixRgb(lightTail, lightHead, 1);
          ctx.globalAlpha = headA;
        }
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // click ripples: a crisp ring plus a softer echo ring
    ripples = ripples.filter((r) => now - r.t < L.rippleLife);
    for (let i = 0; i < ripples.length; i++) {
      const r = ripples[i];
      const prog = (now - r.t) / L.rippleLife;           // 0..1
      const ease = 1 - Math.pow(1 - prog, 3);            // easeOutCubic
      ctx.strokeStyle = L.rippleColor;
      ctx.globalAlpha = 0.75 * (1 - prog);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 4 + L.rippleRadius * ease, 0, Math.PI * 2);
      ctx.stroke();
      if (prog > 0.12) {
        const p2 = (prog - 0.12) / 0.88;
        const e2 = 1 - Math.pow(1 - p2, 3);
        ctx.globalAlpha = 0.4 * (1 - p2);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 4 + L.rippleRadius * 1.5 * e2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function resetEffectState() {
    trailPoints = [];
    ripples = [];
    for (let i = 0; i < particles.length; i++) {
      if (particles[i]) particles[i].active = false;
    }
    lastPointer = null;
  }

  let canvas;
  let ctx;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let particlePoolSize = config.particleCount | 0;
  let lastPointer = null;
  let running = false;
  let reducedMotion = false;
  let animationFrameId = null;
  let lastFrameTime = 0;

  function createCanvas() {
    const c = document.createElement("canvas");
    c.className = "cursor-effect-canvas";
    c.setAttribute("aria-hidden", "true");
    c.setAttribute("role", "presentation");
    document.body.appendChild(c);
    return c;
  }

  function readCssColorVariable(name, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(
      name
    );
    const trimmed = value.trim();
    return trimmed || fallback;
  }

  function initColors() {
    const c1 = readCssColorVariable("--cursor-effect-color-1", config.colors[0]);
    const c2 =
      readCssColorVariable("--cursor-effect-color-2", config.colors[1]) ||
      c1 ||
      "#ffffff";
    if (!Array.isArray(config.colors) || config.colors.length === 0) {
      config.colors = [c1, c2];
    } else {
      config.colors = config.colors.map((c) => c || c1);
    }
  }

  function resize() {
    if (!canvas) return;
    dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function pickColor() {
    const arr = config.colors;
    if (!arr || arr.length === 0) return "#ffffff";
    if (arr.length === 1) return arr[0];
    const i = Math.floor(Math.random() * arr.length);
    return arr[i];
  }

  function initParticles() {
    particles = new Array(particlePoolSize);
    for (let i = 0; i < particlePoolSize; i++) {
      particles[i] = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 0,
        life: 0,
        maxLife: 0,
        active: false,
        color: "#ffffff"
      };
    }
  }

  function spawnBurst(x, y, intensity) {
    if (reducedMotion || !particles.length) return;
    const count = intensity | 0;
    for (let i = 0; i < count; i++) {
      const p = getInactiveParticle();
      if (!p) return;
      const angle = Math.random() * Math.PI * 2;
      const speed =
        config.effectType === "trail"
          ? randomBetween(0.02, 0.12)
          : randomBetween(0.05, 0.25);
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed * width;
      p.vy = Math.sin(angle) * speed * height;
      const minSize = config.particleSize.min;
      const maxSize = config.particleSize.max;
      p.size = randomBetween(minSize, maxSize);
      const baseLife = config.lifeSpan;
      const jitter = baseLife * 0.3;
      p.maxLife = baseLife + randomBetween(-jitter, jitter);
      p.life = p.maxLife;
      p.color = pickColor();
      p.active = true;
    }
  }

  function spawnRipple(x, y) {
    if (reducedMotion || !particles.length) return;
    const ringCount = 12;
    const radiusBase = Math.min(width, height) * 0.08;
    for (let i = 0; i < ringCount; i++) {
      const p = getInactiveParticle();
      if (!p) return;
      const angle = (i / ringCount) * Math.PI * 2;
      const speed = radiusBase / config.lifeSpan;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed * 1000;
      p.vy = Math.sin(angle) * speed * 1000;
      p.size = randomBetween(config.particleSize.min, config.particleSize.max);
      p.maxLife = config.lifeSpan;
      p.life = p.maxLife;
      p.color = pickColor();
      p.active = true;
    }
  }

  function getInactiveParticle() {
    for (let i = 0; i < particlePoolSize; i++) {
      const p = particles[i];
      if (!p.active) return p;
    }
    return null;
  }

  function handlePointerMove(event) {
    if (reducedMotion || !running) return;
    const isMouse = event.pointerType === "mouse" || event.type === "mousemove";
    if (!isMouse) return;
    const x = event.clientX;
    const y = event.clientY;
    if (isLightTheme()) {
      addTrailPoint(x, y);
      return;
    }
    if (!lastPointer) {
      lastPointer = { x, y };
    }
    const dx = x - lastPointer.x;
    const dy = y - lastPointer.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const baseIntensity =
      config.effectType === "trail" ? 2 : config.effectType === "ripple" ? 8 : 4;
    const distanceFactor = Math.min(distance / 12, 4);
    const intensity = baseIntensity + distanceFactor * config.trailLength * 6;
    spawnBurst(x, y, intensity);
    lastPointer.x = x;
    lastPointer.y = y;
  }

  function handlePointerDown(event) {
    if (reducedMotion || !running) return;
    const x = event.clientX;
    const y = event.clientY;
    if (isLightTheme()) {
      if (event.pointerType && event.pointerType !== "mouse") return;
      ripples.push({ x, y, t: performance.now() });
      return;
    }
    if (config.effectType === "ripple") {
      spawnRipple(x, y);
    } else {
      spawnBurst(x, y, 12);
    }
  }

  function animate(timestamp) {
    if (!running || reducedMotion) return;
    animationFrameId = requestAnimationFrame(animate);
    if (!ctx) return;
    if (!lastFrameTime) lastFrameTime = timestamp;
    const delta = timestamp - lastFrameTime;
    lastFrameTime = timestamp;
    const dt = delta;
    ctx.clearRect(0, 0, width, height);
    if (isLightTheme()) {
      drawLight(performance.now());
      return;
    }
    ctx.globalCompositeOperation = config.blendMode || "lighter";
    for (let i = 0; i < particlePoolSize; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      const lifeRatio = p.life / p.maxLife;
      const ease = lifeRatio * lifeRatio;
      p.x += p.vx * (dt / 1000);
      p.y += p.vy * (dt / 1000);
      if (p.x < -50 || p.x > width + 50 || p.y < -50 || p.y > height + 50) {
        p.active = false;
        continue;
      }
      const alpha = ease;
      const size = p.size * (0.5 + 0.5 * ease);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function enableEffect() {
    if (!canvas || reducedMotion) return;
    if (running) return;
    running = true;
    lastFrameTime = 0;
    animationFrameId = requestAnimationFrame(animate);
  }

  function disableEffect() {
    running = false;
    lastPointer = null;
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
    }
  }

  function init() {
    if (canvas || typeof document === "undefined") return;
    const mediaQuery = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    reducedMotion = mediaQuery ? mediaQuery.matches : false;
    canvas = createCanvas();
    ctx = canvas.getContext("2d", { alpha: true });
    initColors();
    resize();
    initParticles();
    if (mediaQuery) {
      mediaQuery.addEventListener("change", (event) => {
        reducedMotion = event.matches;
        if (reducedMotion) {
          canvas.setAttribute("aria-hidden", "true");
          disableEffect();
        } else {
          canvas.removeAttribute("aria-hidden");
          enableEffect();
        }
      });
    }
    if (reducedMotion) {
      canvas.setAttribute("aria-hidden", "true");
      return;
    }
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handlePointerMove, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    // switch effect cleanly when the theme toggle flips data-theme
    if (window.MutationObserver) {
      new MutationObserver(resetEffectState).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"]
      });
    }
    enableEffect();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.disableCursorEffect = disableEffect;
  window.enableCursorEffect = enableEffect;
})();


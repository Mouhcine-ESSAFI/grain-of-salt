/* Grain of Salt: small scripts, no libraries. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 1. Photos and audio appear only when the file exists in the folder. */
$$("[data-photo]").forEach(fig => {
  const img = new Image();
  img.alt = fig.dataset.alt || "";
  img.onload = () => { fig.prepend(img); fig.hidden = false; const alt = $(fig.dataset.replaces || "#none"); if (alt) alt.hidden = true; };
  img.src = fig.dataset.photo;
});
$$("[data-audio]").forEach(box => {
  const a = document.createElement("audio");
  a.controls = true; a.preload = "metadata";
  a.onloadedmetadata = () => { box.append(a); box.hidden = false; };
  a.src = box.dataset.audio;
});

/* 2. Videos load from YouTube only after a click. */
$$("button[data-video]").forEach(b => b.addEventListener("click", () => {
  const box = document.createElement("div"); box.className = "video";
  const f = document.createElement("iframe");
  f.src = "https://www.youtube-nocookie.com/embed/" + b.dataset.video + "?autoplay=1&rel=0";
  f.title = b.dataset.title; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
  f.referrerPolicy = "strict-origin-when-cross-origin";
  box.append(f); b.replaceWith(box); f.focus();
}));

/* 3. Read the page aloud with the browser's own English voice. */
const listen = $("#listen");
if (listen) {
  const synth = window.speechSynthesis;
  if (!synth) listen.parentElement.hidden = true;
  let parts = [], i = -1;
  const clear = () => $$(".reading").forEach(e => e.classList.remove("reading"));
  const stop = () => { i = -1; synth.cancel(); clear(); listen.textContent = "Listen to this page"; };
  const next = () => {
    clear(); if (i < 0) return;
    if (i >= parts.length) return stop();
    const el = parts[i], copy = el.cloneNode(true);
    $$("sup", copy).forEach(s => s.remove());
    const u = new SpeechSynthesisUtterance(copy.textContent.trim());
    u.lang = "en-GB"; u.rate = .97;
    const v = synth.getVoices().find(v => /^en[-_]GB/i.test(v.lang)) || synth.getVoices().find(v => /^en/i.test(v.lang));
    if (v) u.voice = v;
    u.onend = () => { if (i >= 0) { i++; next(); } };
    el.classList.add("reading"); el.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    synth.speak(u);
  };
  listen.addEventListener("click", () => {
    if (i >= 0) return stop();
    parts = $$(".text > p, .text > h2, .text .rules li"); i = 0; listen.textContent = "Stop listening"; next();
  });
  addEventListener("pagehide", () => synth && synth.cancel());
}

/* 4. The salt test on the home page. */
const test = $("#salttest");
if (test) {
  const words = ["No salt needed yet. Tick a box if your message has this problem.",
    "A small pinch. Check that one point before you share it.",
    "A good pinch. Look for a second, independent source.",
    "A spoonful. Wait a day and see if it is still true.",
    "Half the packet. Do not share this message.",
    "The whole packet. Somebody wants you to react, not to think."];
  const update = () => {
    const n = $$("input:checked", test).length, h = n * 30;
    $("#verdict").textContent = words[n];
    $("#pile").setAttribute("d", `M${150 - n * 28} 180 Q150 ${180 - h * 2} ${150 + n * 28} 180Z`);
  };
  test.addEventListener("change", update); update();
}

/* 5. Communication model: noise damages the message, feedback repairs it. */
const noise = $("#noise");
if (noise) {
  const msg = "The meeting is moved to Friday at ten. Please bring your figures.";
  const wrong = { meeting: "eating", moved: "removed", Friday: "Thursday", ten: "noon", bring: "ring", figures: "fingers", Please: "Pleased" };
  const order = ["moved", "Friday", "figures", "ten", "meeting", "bring", "Please"];
  const draw = () => {
    const n = Math.round(noise.value / 100 * order.length), fb = $("#feedback").checked;
    let out = msg;
    if (!fb) order.slice(0, n).forEach(w => { out = out.replace(w, wrong[w]); });
    $("#heard").textContent = out;
    $("#explain").textContent = n === 0 ? "A quiet channel. The receiver understands what the sender meant."
      : fb ? "The noise is still there, but the receiver asks: “Friday at ten, with figures?” The sender confirms, and the mistake disappears."
      : "Words were lost on the way, and nobody has noticed. The sender still believes the message was clear.";
  };
  noise.addEventListener("input", draw); $("#feedback").addEventListener("change", draw); draw();
}

/* 6. Editorial team: choose a hat. */
const hats = $$(".hat");
hats.forEach(b => b.addEventListener("click", () => {
  hats.forEach(x => x.setAttribute("aria-pressed", x === b));
  $("#hatname").textContent = $("strong", b).textContent;
  $("#hattext").textContent = b.dataset.text;
}));

/* 7. Home banner: salt falls and settles on the letters of the title. */
const hero = $("#hero");
if (hero) document.fonts.ready.then(() => {
  const cv = $("canvas", hero), ctx = cv.getContext("2d"), shaker = $(".shaker", hero);
  const small = innerWidth < 700;
  const C = small ? 2 : 3, MAX = 9000; // grain size in pixels, most grains allowed
  let W, H, grid, still, sctx, live = [], count = 0, pour = null, raf = 0, width = 0;
  function setup() {
    const r = hero.getBoundingClientRect(); width = r.width;
    W = Math.ceil(r.width / C); H = Math.ceil(r.height / C);
    cv.width = W * C; cv.height = H * C; cv.style.width = W * C + "px"; cv.style.height = H * C + "px";
    still = document.createElement("canvas"); still.width = cv.width; still.height = cv.height; sctx = still.getContext("2d");
    const m = document.createElement("canvas"); m.width = W * C; m.height = H * C;
    const g = m.getContext("2d", { willReadFrequently: true });
    $$("h1 span", hero).forEach(s => {
      const b = s.getBoundingClientRect(), cs = getComputedStyle(s);
      g.font = cs.fontSize + " " + cs.fontFamily;
      const t = g.measureText(s.textContent);
      const base = b.top - r.top + (b.height - t.fontBoundingBoxAscent - t.fontBoundingBoxDescent) / 2 + t.fontBoundingBoxAscent;
      g.fillText(s.textContent, b.left - r.left, base);
    });
    const px = g.getImageData(0, 0, W * C, H * C).data;
    grid = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (px[((y * C + 1) * W * C + x * C + 1) * 4 + 3] > 120) grid[y * W + x] = 2;
    live = []; count = 0;
  }
  const free = (x, y) => x >= 0 && x < W && y < H && !grid[y * W + x];
  const tint = () => Math.random() < .8 ? "#fff" : "#ffe9e5";
  function add(x, y, n) {
    for (let k = 0; k < n && count < MAX; k++) {
      const gx = Math.round(x / C + (Math.random() - .5) * 26), gy = Math.round(y / C + Math.random() * 8);
      if (free(gx, gy) && gy >= 0) { live.push({ x: gx, y: gy, c: tint() }); count++; }
    }
  }
  function step() {
    const keep = [];
    for (const p of live) {
      let moved = true;
      for (let s = 0; s < 4 && moved; s++) {
        const d = Math.random() < .5 ? 1 : -1;
        if (free(p.x, p.y + 1)) p.y++;
        else if (free(p.x + d, p.y + 1)) { p.x += d; p.y++; }
        else if (free(p.x - d, p.y + 1)) { p.x -= d; p.y++; }
        else moved = false;
      }
      if (small && p.y >= H - 1) { count--; continue; } // on phones the salt leaves the screen
      if (moved) keep.push(p);
      else { grid[p.y * W + p.x] = 1; sctx.fillStyle = p.c; sctx.fillRect(p.x * C, p.y * C, C, C); }
    }
    live = keep;
  }
  function paint() {
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(still, 0, 0);
    for (const p of live) { ctx.fillStyle = p.c; ctx.fillRect(p.x * C, p.y * C, C, C); }
  }
  function frame(t) {
    if (pour) {
      if (pour.auto) {
        if (!pour.t0) pour.t0 = t;
        const k = (t - pour.t0) / pour.ms;
        if (k >= 1) { pour = null; shaker.classList.remove("shaking"); }
        else add(pour.x0 + (pour.x1 - pour.x0) * (.5 - .5 * Math.cos(k * Math.PI * 4)), 2, 14);
      } else add(pour.x, pour.y, 14);
    }
    step(); paint();
    raf = (pour || live.length) ? requestAnimationFrame(frame) : 0;
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function title() {
    const r = hero.getBoundingClientRect(), a = $$("h1 span", hero).map(s => s.getBoundingClientRect());
    return { x0: Math.min(...a.map(b => b.left)) - r.left + 10, x1: Math.max(...a.map(b => b.right)) - r.left - 10 };
  }
  function auto(ms) {
    const e = title();
    if (calm) { for (let i = 0; i < 180; i++) { add(e.x0 + Math.random() * (e.x1 - e.x0), 2, 14); step(); } while (live.length) step(); paint(); return; }
    pour = { auto: true, ms, ...e }; shaker.classList.add("shaking"); go();
  }
  setup(); auto(4200);
  $("#shake").addEventListener("click", () => { if (count > MAX - 800) setup(); auto(2600); });
  hero.addEventListener("pointerdown", e => {
    if (e.target.closest("a,button") || calm || e.pointerType === "touch") return;
    const r = hero.getBoundingClientRect(); pour = { x: e.clientX - r.left, y: e.clientY - r.top }; e.preventDefault(); go();
  });
  addEventListener("pointermove", e => { if (pour && !pour.auto) { const r = hero.getBoundingClientRect(); pour.x = e.clientX - r.left; pour.y = e.clientY - r.top; } });
  addEventListener("pointerup", () => { if (pour && !pour.auto) pour = null; });
  let wait; addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { if (Math.abs(hero.getBoundingClientRect().width - width) > 2) { pour = null; setup(); paint(); auto(1800); } }, 250); });
});

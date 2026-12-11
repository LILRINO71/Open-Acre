/* Open Acre: interactions & motion */
(() => {
  const reduce = false /* always animate (site owner choice) */;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const SVGNS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs = {}) => {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };

  /* ---------- Topographic background ---------- */
  const topo = $("#topo");
  if (topo) {
    const cx = 720, cy = 380;
    for (let i = 0; i < 18; i++) {
      const r = 50 + i * 52;
      let d = "";
      const N = 140;
      for (let k = 0; k <= N; k++) {
        const t = (k / N) * Math.PI * 2;
        const w = 1 + 0.07 * Math.sin(3 * t + i * 0.45) + 0.045 * Math.sin(5 * t - i * 0.3) + 0.03 * Math.cos(2 * t + i * 0.8);
        const x = cx + Math.cos(t) * r * w * 1.12;
        const y = cy + Math.sin(t) * r * w * 0.86;
        d += (k ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      }
      topo.appendChild(svgEl("path", { d: d + "Z" }));
    }
  }

  /* ---------- Parcel map (hero) ---------- */
  const map = $("#parcelMap");
  const mapCount = $("#mapCount");
  // h = existing home, p = becomes park, b = becomes business, e = stays empty
  const layout = [
    "h p h b h",
    "b h p h p",
    "h p e h b",
    "p h b p h",
    "h b h p h",
  ].map(r => r.split(" "));
  const order = [6, 1, 13, 3, 15, 9, 21, 17, 5, 11, 23, 18];
  const lots = [];
  if (map) {
    const size = 70, gap = 10, off = 8;
    const roads = svgEl("g", { fill: "none", stroke: "#F3EBDC", "stroke-width": "2", "stroke-dasharray": "6 8", opacity: ".8" });
    for (let i = 1; i < 5; i++) {
      const p = off + i * (size + gap) - gap / 2;
      roads.appendChild(svgEl("path", { d: `M${p} 0V400` }));
      roads.appendChild(svgEl("path", { d: `M0 ${p}H400` }));
    }
    map.appendChild(roads);

    layout.forEach((row, r) => row.forEach((type, c) => {
      const x = off + c * (size + gap), y = off + r * (size + gap);
      const g = svgEl("g", { class: "lot " + (type === "h" ? "home" : "empty"), transform: `translate(${x} ${y})` });
      g.appendChild(svgEl("rect", { class: "base", width: size, height: size, rx: 7 }));
      g.appendChild(svgEl("rect", { class: "hatch", width: size, height: size, rx: 7 }));
      // decorations
      const home = svgEl("g", { class: "deco deco-home" });
      home.appendChild(svgEl("rect", { x: 18, y: 22, width: 34, height: 28, rx: 3, fill: "#BFAE8E" }));
      home.appendChild(svgEl("path", { d: "M14 24 35 10 56 24", fill: "none", stroke: "#A8977A", "stroke-width": 3, "stroke-linejoin": "round" }));
      g.appendChild(home);
      const park = svgEl("g", { class: "deco deco-park" });
      park.appendChild(svgEl("circle", { cx: 20, cy: 22, r: 10, fill: "#4E8668" }));
      park.appendChild(svgEl("circle", { cx: 50, cy: 48, r: 12, fill: "#9DB59A" }));
      park.appendChild(svgEl("circle", { cx: 48, cy: 20, r: 7, fill: "#4E8668" }));
      park.appendChild(svgEl("path", { d: "M8 58C24 46 40 64 62 52", fill: "none", stroke: "#E3D3B0", "stroke-width": 3, "stroke-linecap": "round" }));
      g.appendChild(park);
      const biz = svgEl("g", { class: "deco deco-biz" });
      biz.appendChild(svgEl("rect", { x: 12, y: 14, width: 46, height: 8, rx: 2, fill: "#F3EBDC", opacity: ".9" }));
      [[14, 30], [32, 30], [14, 44], [32, 44]].forEach(([wx, wy]) => biz.appendChild(svgEl("rect", { x: wx, y: wy, width: 12, height: 9, rx: 1.5, fill: "#F3EBDC", opacity: ".75" })));
      biz.appendChild(svgEl("rect", { x: 48, y: 30, width: 10, height: 26, rx: 1.5, fill: "#7E2E14" }));
      g.appendChild(biz);
      map.appendChild(g);
      lots.push({ g, type, x, y });
    }));

    const tag = svgEl("g", { class: "map-tag" });
    const tagRect = svgEl("rect", { width: 92, height: 22, rx: 11 });
    const tagText = svgEl("text", { x: 46, y: 15, "text-anchor": "middle" });
    tag.append(tagRect, tagText);
    map.appendChild(tag);

    let step = 0, timer = null, running = false;
    const finalState = () => {
      order.forEach(i => { const l = lots[i]; l.g.classList.remove("empty"); l.g.classList.add(l.type === "p" ? "park" : "biz"); });
      mapCount.textContent = order.length;
    };
    const reset = () => {
      order.forEach(i => { lots[i].g.classList.remove("park", "biz"); lots[i].g.classList.add("empty"); });
      mapCount.textContent = 0; step = 0;
    };
    const flip = () => {
      if (step >= order.length) {
        tag.classList.remove("show");
        timer = setTimeout(() => { reset(); timer = setTimeout(flip, 900); }, 3800);
        return;
      }
      const l = lots[order[step]];
      const kind = l.type === "p" ? "park" : "biz";
      l.g.classList.remove("empty");
      l.g.classList.add(kind, "flash");
      setTimeout(() => l.g.classList.remove("flash"), 900);
      tagText.textContent = kind === "park" ? "+ PARK" : "+ LOCAL BIZ";
      const tx = Math.min(Math.max(l.x + 35 - 46, 4), 304);
      const ty = l.y > 30 ? l.y - 14 : l.y + 76;
      tag.setAttribute("transform", `translate(${tx} ${ty})`);
      tag.classList.add("show");
      step++;
      mapCount.textContent = step;
      timer = setTimeout(flip, 850);
    };
    if (reduce) finalState();
    else {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !running) { running = true; timer = setTimeout(flip, step ? 300 : 1300); }
        else if (!e.isIntersecting && running) { running = false; clearTimeout(timer); }
      }, { threshold: 0.2 }).observe(map);
    }
  }

  /* ---------- Waffle ---------- */
  const waffle = $("#waffle");
  if (waffle) {
    // highlight 38 cells, scattered but stable
    const lit = new Set();
    let seed = 7;
    const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    while (lit.size < 38) lit.add(Math.floor(rand() * 100));
    for (let i = 0; i < 100; i++) {
      const c = document.createElement("i");
      c.style.setProperty("--i", i);
      if (lit.has(i)) c.className = "v";
      waffle.appendChild(c);
    }
  }

  /* ---------- Counters ---------- */
  const fmt = (el, v) => {
    const dec = +(el.dataset.decimals || 0);
    return (el.dataset.prefix || "") + v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (el.dataset.suffix || "");
  };
  const counters = $$("[data-count]");
  const runCount = el => {
    const end = parseFloat(el.dataset.count);
    if (reduce) { el.textContent = fmt(el, end); return; }
    const dur = 1800, t0 = performance.now();
    const tick = t => {
      const p = Math.min((t - t0) / dur, 1);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(el, end * e);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (!reduce) counters.forEach(el => (el.textContent = fmt(el, 0)));

  /* ---------- Reveal on scroll ---------- */
  document.documentElement.classList.remove("no-js");
  // stagger siblings in grids
  $$(".panels, .proof-grid, .inv-grid, .concepts, .split").forEach(group => {
    $$("[data-reveal]", group).forEach((el, i) => el.style.setProperty("--rd", i * 110 + "ms"));
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add("is-in");
      $$("[data-count]", el).forEach(runCount);
      if (el.dataset.count) runCount(el);
      io.unobserve(el);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  $$("[data-reveal], #alloc").forEach(el => io.observe(el));
  // counters not inside a reveal container
  counters.filter(el => !el.closest("[data-reveal]")).forEach(el => io.observe(el));

  /* ---------- Nav: scrolled state, hide on scroll down, progress ---------- */
  const nav = $("#nav");
  const bar = $("#progressBar");
  let lastY = 0, ticking = false, upAcc = 0, hidden = false, docH = 0, quoteNear = false;
  const measureH = () => { docH = document.documentElement.scrollHeight - innerHeight; };
  measureH();
  addEventListener("resize", measureH);
  addEventListener("load", measureH);
  if (window.ResizeObserver) new ResizeObserver(measureH).observe(document.body);
  setTimeout(() => { if (quote) new IntersectionObserver(es => { quoteNear = es[0].isIntersecting; }, { rootMargin: "200px 0px" }).observe(quote); }, 0);
  // is a full-screen pinned scene on screen right now?
  const inScene = () => !!(window.ScrollTrigger && window.ScrollTrigger.getAll().some(t => t.pin && t.isActive));
  const onScroll = () => {
    const y = window.scrollY;
    const dy = y - lastY;
    bar.style.transform = `scaleX(${docH > 0 ? Math.min(y / docH, 1) : 0})`;
    const scrolled = y > 20;
    if (scrolled !== nav.classList.contains("scrolled")) nav.classList.toggle("scrolled", scrolled);
    // header: hide going down, come back only after a real scroll up (not tiny jitters), never mid-scene
    if (dy > 0) upAcc = 0; else upAcc -= dy;
    let hide = hidden;
    if (y < 300) hide = false;
    else if (dy > 2) hide = true;
    else if (upAcc > 160) hide = inScene();
    if (y >= 300 && hide === false && hidden === false && inScene()) hide = true;
    if ($("#navLinks").classList.contains("open")) hide = false;
    if (hide !== hidden) { hidden = hide; nav.classList.toggle("hidden", hide); }
    lastY = y;
    if (quoteNear) quoteScroll();
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });

  /* Active section link */
  const links = $$(".nav-links a");
  const sectionIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ["mission", "problem", "plan", "projects", "proof", "donate"].forEach(id => { const s = document.getElementById(id); if (s) sectionIO.observe(s); });

  /* Mobile menu */
  const menuBtn = $("#menuBtn"), navLinks = $("#navLinks");
  const setMenu = open => {
    navLinks.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
    if (open) nav.classList.remove("hidden");
  };
  menuBtn.addEventListener("click", () => setMenu(!navLinks.classList.contains("open")));
  links.forEach(a => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", e => { if (e.key === "Escape" && navLinks.classList.contains("open")) { setMenu(false); menuBtn.focus(); } });

  /* ---------- Quote: scroll-lit words ---------- */
  const quote = $("#quoteText");
  let words = [];
  if (quote) {
    const text = quote.textContent.trim();
    quote.setAttribute("aria-label", text);
    quote.textContent = "";
    text.split(" ").forEach((w, i, arr) => {
      const s = document.createElement("span");
      s.className = "w" + (/fields/.test(w) ? " hl" : "");
      s.setAttribute("aria-hidden", "true");
      s.textContent = w;
      quote.appendChild(s);
      if (i < arr.length - 1) quote.appendChild(document.createTextNode(" "));
    });
    words = $$(".w", quote);
  }
  function quoteScroll() {
    if (!quote || reduce) return;
    const r = quote.getBoundingClientRect();
    const start = innerHeight * 0.85, end = innerHeight * 0.35;
    const p = Math.min(Math.max((start - r.top) / (start - end), 0), 1);
    const n = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle("on", i < n));
  }
  onScroll();

  /* ---------- Plan cycle ---------- */
  const steps = $$(".step");
  const nodes = $$(".cnode");
  const prog = $("#cycleProgress");
  const CIRC = 942.48;
  let active = 0, cycleTimer = null, paused = false, inView = false;
  const DUR = 4200;
  const setStep = (i, user = false) => {
    active = i;
    steps.forEach((s, k) => {
      const on = k === i;
      s.classList.toggle("is-active", on);
      s.setAttribute("aria-pressed", on);
      s.classList.remove("timing");
    });
    nodes.forEach((n, k) => { n.classList.toggle("on", k <= i); n.classList.toggle("cur", k === i); });
    prog.style.strokeDashoffset = CIRC * (1 - (i + 1) / 4);
    if (!reduce && !paused && inView) {
      const s = steps[i];
      s.style.setProperty("--dur", DUR + "ms");
      void s.offsetWidth;
      s.classList.add("timing");
    }
    if (user) restartCycle();
  };
  const restartCycle = () => {
    clearInterval(cycleTimer);
    if (reduce || paused || !inView) return;
    cycleTimer = setInterval(() => setStep((active + 1) % 4), DUR);
  };
  steps.forEach((s, i) => s.addEventListener("click", () => setStep(i, true)));
  const stepsList = $("#steps");
  if (stepsList) {
    ["mouseenter", "focusin"].forEach(ev => stepsList.addEventListener(ev, () => { paused = true; clearInterval(cycleTimer); steps.forEach(s => s.classList.remove("timing")); }));
    ["mouseleave", "focusout"].forEach(ev => stepsList.addEventListener(ev, () => { paused = false; setStep(active); restartCycle(); }));
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView) { setStep(active); restartCycle(); } else clearInterval(cycleTimer);
    }, { threshold: 0.35 }).observe($(".plan-grid"));
  }
  setStep(0);

  /* ---------- Before / after slider ---------- */
  const ba = $("#ba"), range = $("#baRange");
  if (ba && range) {
    const setPos = v => ba.style.setProperty("--pos", v + "%");
    range.addEventListener("input", () => setPos(range.value));
    range.addEventListener("pointerdown", () => ba.classList.add("dragging"));
    addEventListener("pointerup", () => ba.classList.remove("dragging"));
    // Intro sweep once
    if (!reduce) {
      new IntersectionObserver(([e], obs) => {
        if (!e.isIntersecting) return;
        obs.disconnect();
        const keys = [[0, 50], [700, 82], [1500, 22], [2300, 50]];
        const t0 = performance.now();
        const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        let cancelled = false;
        range.addEventListener("pointerdown", () => (cancelled = true), { once: true });
        range.addEventListener("keydown", () => (cancelled = true), { once: true });
        const tick = now => {
          if (cancelled) return;
          const t = now - t0;
          let k = keys.findIndex(([kt]) => kt > t);
          if (k === -1) { setPos(50); range.value = 50; return; }
          const [ta, va] = keys[k - 1], [tb, vb] = keys[k];
          const v = va + (vb - va) * ease((t - ta) / (tb - ta));
          setPos(v.toFixed(2)); range.value = Math.round(v);
          requestAnimationFrame(tick);
        };
        setTimeout(() => requestAnimationFrame(tick), 400);
      }, { threshold: 0.55 }).observe(ba);
    }
  }

  /* ---------- Donate ---------- */
  const form = $("#donateForm");
  if (form) {
    const custom = $("#custom"), sqftEl = $("#impactSqft"), perEl = $("#impactPer"), amtEl = $("#donateAmt"), impact = $(".impact");
    const PRICE_PER_ACRE = 50000, SQFT_PER_ACRE = 43560;
    let shown = 87;
    const getAmt = () => {
      const c = parseFloat(custom.value);
      if (c > 0) return c;
      const r = form.querySelector('input[name="amt"]:checked');
      return r ? +r.value : 0;
    };
    const update = () => {
      const amt = getAmt();
      const monthly = form.querySelector('input[name="freq"]:checked').value === "month";
      const sqft = Math.round((amt / PRICE_PER_ACRE) * SQFT_PER_ACRE * (monthly ? 12 : 1));
      amtEl.textContent = "$" + amt.toLocaleString("en-US") + (monthly ? "/mo" : "");
      perEl.textContent = monthly ? "every year" : "";
      const from = shown, to = sqft, t0 = performance.now();
      shown = sqft;
      impact.classList.remove("bump"); void impact.offsetWidth; impact.classList.add("bump");
      if (reduce) { sqftEl.textContent = to.toLocaleString("en-US"); return; }
      const tick = t => {
        const p = Math.min((t - t0) / 500, 1);
        sqftEl.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))).toLocaleString("en-US");
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    $$('input[name="amt"]', form).forEach(r => r.addEventListener("change", () => { custom.value = ""; update(); }));
    $$('input[name="freq"]', form).forEach(r => r.addEventListener("change", update));
    custom.addEventListener("input", () => {
      if (custom.value) $$('input[name="amt"]', form).forEach(r => (r.checked = false));
      else $("#a100").checked = true;
      update();
    });
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (getAmt() <= 0) { custom.focus(); toast("Pick an amount first."); return; }
      $("#thanksSqft").textContent = sqftEl.textContent;
      const dlg = $("#thanks");
      if (dlg.showModal) dlg.showModal(); else alert("Thank you! This is a student project, so no money was collected.");
    });
  }

  /* ---------- Share ---------- */
  const toastEl = $("#toast");
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("show"), 3200);
  }
  const shareBtn = $("#shareBtn");
  if (shareBtn) shareBtn.addEventListener("click", async () => {
    const data = { title: "Open Acre", text: "Turning Menifee's empty land into places to play.", url: location.href };
    if (navigator.share) {
      try { await navigator.share(data); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(location.href); toast("Link copied to clipboard"); }
    catch { toast("Copy the address bar link to share"); }
  });

  /* ---------- Button glow follows cursor ---------- */
  $$(".btn").forEach(b => b.addEventListener("pointermove", e => {
    const r = b.getBoundingClientRect();
    b.style.setProperty("--mx", e.clientX - r.left + "px");
    b.style.setProperty("--my", e.clientY - r.top + "px");
  }));
})();

/* Open Acre: cinematic scroll layer (Apple / DJI style). Needs gsap + ScrollTrigger. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const NS = "http://www.w3.org/2000/svg";
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  /* ---------- Build the aerial map ---------- */
  const map = $("#czMap");
  let lotG = null, parkG = null, outline = null, city = null, nextLots = [];
  if (map) {
    const defs = mk("defs", {}, map);
    const pat = mk("pattern", { id: "czDry", width: 7, height: 7, patternUnits: "userSpaceOnUse", patternTransform: "rotate(35)" }, defs);
    mk("rect", { width: 7, height: 7, fill: "#D8C49E" }, pat);
    mk("path", { d: "M0 0V7", stroke: "#BFA57A", "stroke-width": 1.3 }, pat);
    mk("rect", { width: 1600, height: 1000, fill: "#7d776d" }, map);
    city = mk("g", {}, map);
    // road center lines
    for (let i = 0; i <= 9; i++) mk("path", { d: `M${-43.5 + i * 200 - 13} 0V1000`, stroke: "#e9dfc9", "stroke-width": 1.5, "stroke-dasharray": "10 12", opacity: .45 }, city);
    for (let j = 0; j <= 7; j++) mk("path", { d: `M0 ${-13.5 + j * 160 - 13}H1600`, stroke: "#e9dfc9", "stroke-width": 1.5, "stroke-dasharray": "10 12", opacity: .45 }, city);
    const LW = 87, LH = 67;
    const roofs = ["#b9876a", "#a7a29a", "#c79a6b", "#9c8f86", "#d0a77e"];
    const empties = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) for (let c = 0; c < 2; c++) for (let r = 0; r < 2; r++) {
      const x = -43.5 + i * 200 + c * LW, y = -13.5 + j * 160 + r * LH;
      const target = i === 4 && j === 3 && c === 0 && r === 0;
      if (target) continue;
      const v = rnd();
      const g = mk("g", {}, city);
      if (v < .58) {
        mk("rect", { x, y, width: LW - 2, height: LH - 2, fill: "#e5d8bd" }, g);
        const hw = 38 + rnd() * 14, hh = 26 + rnd() * 8;
        const hx = x + 8 + rnd() * (LW - hw - 18), hy = y + 8 + rnd() * (LH - hh - 18);
        mk("rect", { x: hx, y: hy, width: hw, height: hh, fill: roofs[(rnd() * roofs.length) | 0], rx: 2 }, g);
        mk("path", { d: `M${hx} ${hy + hh / 2}H${hx + hw}`, stroke: "rgba(0,0,0,.18)", "stroke-width": 1.5 }, g);
        if (rnd() < .3) mk("rect", { x: x + LW - 26, y: y + LH - 20, width: 16, height: 10, rx: 3, fill: "#7fb6c2" }, g);
        if (rnd() < .7) mk("circle", { cx: x + 10 + rnd() * (LW - 20), cy: y + LH - 10, r: 6 + rnd() * 4, fill: "#6f8f5f" }, g);
      } else if (v < .86) {
        mk("rect", { x, y, width: LW - 2, height: LH - 2, fill: "url(#czDry)" }, g);
        for (let k = 0; k < 3; k++) mk("circle", { cx: x + 8 + rnd() * (LW - 16), cy: y + 8 + rnd() * (LH - 16), r: 2 + rnd() * 2, fill: "#9a8a5e" }, g);
        empties.push({ x, y, d: Math.hypot(x - 756, y - 466) });
      } else if (v < .93) {
        mk("rect", { x, y, width: LW - 2, height: LH - 2, fill: "#7e9f6e" }, g);
        for (let k = 0; k < 4; k++) mk("circle", { cx: x + 10 + rnd() * (LW - 20), cy: y + 10 + rnd() * (LH - 20), r: 6 + rnd() * 5, fill: "#4f7a55" }, g);
      } else {
        mk("rect", { x, y, width: LW - 2, height: LH - 2, fill: "#b9b2a5" }, g);
        mk("rect", { x: x + 8, y: y + 8, width: LW - 18, height: 26, fill: "#dcd6cb" }, g);
        for (let k = 0; k < 6; k++) mk("path", { d: `M${x + 10 + k * 12} ${y + 42}v16`, stroke: "#eee", "stroke-width": 1.2 }, g);
      }
    }
    // the target lot
    const tx = -43.5 + 4 * 200, ty = -13.5 + 3 * 160;
    lotG = mk("g", { class: "cz-lot" }, map);
    mk("rect", { x: tx, y: ty, width: LW - 2, height: LH - 2, fill: "url(#czDry)" }, lotG);
    parkG = mk("g", { opacity: 0 }, lotG);
    mk("rect", { x: tx, y: ty, width: LW - 2, height: LH - 2, fill: "#86a974" }, parkG);
    mk("path", { class: "cz-path", d: `M${tx} ${ty + 50} C${tx + 25} ${ty + 30} ${tx + 50} ${ty + 58} ${tx + 85} ${ty + 22}`, stroke: "#e9d7ad", "stroke-width": 3.2, fill: "none", "stroke-linecap": "round" }, parkG);
    [[14, 14, 8], [34, 12, 6], [70, 46, 9], [58, 12, 6], [16, 40, 6]].forEach(([dx, dy, r]) => {
      mk("circle", { class: "cz-tree", cx: tx + dx, cy: ty + dy, r, fill: "#3f6b4a" }, parkG);
    });
    mk("rect", { class: "cz-tree", x: tx + 40, y: ty + 38, width: 12, height: 3, rx: 1, fill: "#C4532E" }, parkG);
    outline = mk("rect", { x: tx - 2, y: ty - 2, width: LW + 2, height: LH + 2, fill: "none", stroke: "#E6A53C", "stroke-width": 2.5, "stroke-dasharray": 310, "stroke-dashoffset": 310, rx: 3 }, map);
    // nearest empty lots become parks at the end
    empties.sort((a, b) => a.d - b.d).slice(0, 6).forEach(e => {
      nextLots.push(mk("rect", { x: e.x, y: e.y, width: LW - 2, height: LH - 2, fill: "#86a974", opacity: 0 }, map));
    });
  }

  /* ---------- Garden sprouts + shop awning ---------- */
  const sprouts = $(".p-sprouts");
  if (sprouts) [170, 215, 260].forEach(y => { for (let x = 52; x < 360; x += 28) mk("path", { class: "p-pop", d: `M${x} ${y + 4}c-8-4-10-12-8-16 6 1 9 6 8 16Zm0 0c6-6 13-6 15-3-3 4-9 5-15 3Z`, fill: y === 215 ? "#3E7459" : "#2E5B45" }, sprouts); });
  const awn = $(".p-awn");
  if (awn) for (let k = 0; k < 10; k++) {
    const x = 60 + k * 28;
    mk("path", { class: "p-pop", d: `M${x} 100h28v34a14 14 0 0 1-28 0Z`, fill: k % 2 ? "#EDE5D4" : "#C4532E", stroke: "#1B2A22", "stroke-width": 3 }, awn);
  }

  /* ---------- Statement: split into words ---------- */
  const cs = $("#csText");
  if (cs) {
    cs.setAttribute("aria-label", cs.textContent.replace(/\s+/g, " ").trim());
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
          const s = document.createElement("span"); s.className = "cs-w"; s.textContent = p; s.setAttribute("aria-hidden", "true");
          frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(cs);
  }

  const G = window.gsap, ST = window.ScrollTrigger;
  if (!G || !ST) { $$(".cs-w").forEach(w => (w.style.opacity = 1)); return; }
  G.registerPlugin(ST);
  ST.config({ ignoreMobileResize: true, limitCallbacks: true });

  /* Always measure scroll scenes top-to-bottom. A pinned scene adds scroll length, so every scene
     below it must be measured after it, or it starts too early and overlaps the one above. */
  const docOrder = (a, b) => {
    const ca = a.vars.containerAnimation ? 1 : 0, cb = b.vars.containerAnimation ? 1 : 0;
    if (ca !== cb) return ca - cb;
    const ea = a.trigger, eb = b.trigger;
    if (!ea || !eb || ea === eb) return 0;
    return ea.compareDocumentPosition(eb) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  };
  const nativeSort = ST.sort.bind(ST);
  ST.sort = fn => nativeSort(fn || docOrder);
  ST.addEventListener("refreshInit", () => ST.sort());


  /* ---------- Hero: Apple-style push back ---------- */
  G.to(".hero-copy", { scale: .9, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  /* ---------- Zoom-through ---------- */
  if (map) {
    const alt = $("#czAlt"), altV = { v: 1200 };
    const setAlt = () => { alt.textContent = Math.round(altV.v).toLocaleString("en-US"); };
    const caps = $$(".cz-cap");
    const capIn = (c, at) => tl.fromTo(c, { opacity: 0, y: 40, filter: "blur(10px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: .45, ease: "power2.out" }, at);
    const capOut = (c, at) => tl.to(c, { opacity: 0, y: -30, filter: "blur(8px)", duration: .35, ease: "power2.in" }, at);
    const trees = $$(".cz-tree", parkG), path = $(".cz-path", parkG);
    const pl = path.getTotalLength ? path.getTotalLength() : 120;
    G.set(path, { strokeDasharray: pl, strokeDashoffset: pl });
    G.set(trees, { scale: 0, transformOrigin: "50% 50%", transformBox: "fill-box" });

    const tl = G.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: ".cz", start: "top top", end: () => "+=" + innerHeight * 4.2, pin: ".cz-stage", scrub: 1, anticipatePin: 1, invalidateOnRefresh: true }
    });
    const frameStart = innerWidth < 760 ? "inset(40% 14% 14% 14% round 28px)" : "inset(38% 30% 10% 30% round 36px)";
    tl.fromTo(".cz-frame", { clipPath: frameStart }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1, ease: "power2.inOut" }, 0)
      .fromTo(map, { scale: 1.35 }, { scale: 1, duration: 1, ease: "power2.out" }, 0)
      .to(".cz-title", { scale: 1.25, yPercent: -40, opacity: 0, filter: "blur(14px)", duration: .8, ease: "power2.in" }, 0)
      .to([".cz-shade", ".cz-hud"], { opacity: 1, duration: .5 }, .6);
    capIn(caps[0], .9);
    capOut(caps[0], 1.6);
    tl.to(map, { scale: () => (innerWidth < 760 ? 4 : 4.6), duration: 1.4, ease: "power2.inOut" }, 1.6)
      .to(city, { opacity: .45, duration: .8 }, 1.9)
      .to(outline, { attr: { "stroke-dashoffset": 0 }, duration: .6 }, 2.4)
      .to(altV, { v: 140, duration: 1.4, ease: "power2.inOut", onUpdate: setAlt }, 1.6);
    capIn(caps[1], 2.5);
    capOut(caps[1], 3.2);
    tl.to(parkG, { opacity: 1, duration: .3 }, 3.3)
      .to(path, { strokeDashoffset: 0, duration: .5 }, 3.4)
      .to(trees, { scale: 1, duration: .35, stagger: .06, ease: "back.out(2.2)" }, 3.45);
    capIn(caps[2], 3.5);
    capOut(caps[2], 4.3);
    tl.to(map, { scale: 1.7, duration: 1.1, ease: "power2.inOut" }, 4.3)
      .to(city, { opacity: 1, duration: .6 }, 4.3)
      .to(outline, { opacity: 0, duration: .4 }, 4.3)
      .to(altV, { v: 700, duration: 1.1, ease: "power2.inOut", onUpdate: setAlt }, 4.3)
      .to(nextLots, { opacity: 1, duration: .25, stagger: .12 }, 4.7);
    capIn(caps[3], 4.8);
    tl.to({}, { duration: .5 });
  }

  /* ---------- Statement: words light up ---------- */
  if (cs) {
    G.to($$(".cs-w", cs), {
      opacity: 1, ease: "none", stagger: .1,
      scrollTrigger: { trigger: ".cs", start: "top top", end: () => "+=" + innerHeight * 1.6, pin: ".cs-stage", scrub: .6, anticipatePin: 1 }
    });
  }

  /* ---------- Horizontal gallery ---------- */
  const track = $("#hzTrack");
  if (track) {
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const hz = G.to(track, {
      x: () => -dist(), ease: "none",
      scrollTrigger: { trigger: ".hz", start: "top top", end: () => "+=" + dist() * 1.1, pin: ".hz-pin", scrub: .8, anticipatePin: 1, invalidateOnRefresh: true }
    });
    G.to("#hzBar", { scaleX: 1, ease: "none", scrollTrigger: { trigger: ".hz", start: "top top", end: () => "+=" + dist() * 1.1, scrub: .8, invalidateOnRefresh: true } });
    $$(".hz-card", track).forEach((card, i) => {
      const art = $(".hz-art", card);
      G.fromTo(art, { xPercent: 22, rotate: 4, scale: .9 }, { xPercent: -8, rotate: -2, scale: 1, ease: "none", scrollTrigger: { trigger: card, containerAnimation: hz, start: "left right", end: "right left", scrub: true } });
      G.fromTo($(".hz-copy", card), { x: 60, opacity: .2 }, { x: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: card, containerAnimation: hz, start: "left 95%", end: "left 35%", scrub: true } });
      const pops = $$(".p-pop", card), draws = $$(".p-draw", card);
      const tl = G.timeline({ scrollTrigger: i === 0 ? { trigger: ".hz", start: "top 60%", toggleActions: "play none none reverse" } : { trigger: card, containerAnimation: hz, start: "left 70%", toggleActions: "play none none reverse" } });
      if (pops.length) tl.from(pops, { scale: 0, duration: .6, ease: "back.out(2)", stagger: .04 }, 0);
      draws.forEach(d => {
        const L = d.getTotalLength();
        tl.fromTo(d, { strokeDasharray: L + " " + L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.2, ease: "power2.out" }, .1);
      });
    });
    const loops = [
      G.to(".p-swing", { rotate: 14, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: -1, startAt: { rotate: -14 }, paused: true }),
      G.to(".p-sun", { scale: 1.12, duration: 2, ease: "sine.inOut", yoyo: true, repeat: -1, paused: true })
    ];
    ST.create({ trigger: ".hz", start: "top bottom", end: "bottom top", onToggle: s => loops.forEach(l => (s.isActive ? l.play() : l.pause())) });
  }

  ST.sort();
  ST.refresh();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { ST.sort(); ST.refresh(); });
})();

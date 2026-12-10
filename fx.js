/* Open Acre: motion layer. Depends (optionally) on gsap, ScrollTrigger, Lenis. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  if (G && ST) G.registerPlugin(ST);

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    try {
      lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
      if (G && ST) {
        lenis.on("scroll", ST.update);
        G.ticker.add(t => lenis.raf(t * 1000));
        G.ticker.lagSmoothing(0);
      } else {
        const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
        requestAnimationFrame(raf);
      }
      // anchor links glide
      document.addEventListener("click", e => {
        const a = e.target.closest('a[href^="#"]');
        if (!a) return;
        const id = a.getAttribute("href");
        if (id.length < 2) { e.preventDefault(); lenis.scrollTo(0); return; }
        const t = document.querySelector(id);
        if (!t) return;
        e.preventDefault();
        lenis.scrollTo(t, { offset: -70, duration: 1.4 });
        history.replaceState(null, "", id);
      });
    } catch (err) { lenis = null; }
  }

  /* ---------- Preloader ---------- */
  const startHero = () => root.classList.remove("is-loading");
  const runPreloader = () => {
    if (reduce || !G) { startHero(); return; }
    const cols = document.createElement("div");
    cols.className = "pl"; cols.setAttribute("aria-hidden", "true");
    cols.innerHTML = "<i class='pl-col'></i>".repeat(5);
    const ui = document.createElement("div");
    ui.className = "pl-ui"; ui.setAttribute("aria-hidden", "true");
    ui.innerHTML = `<div class="pl-top"><span>Open Acre</span><span>Menifee, CA</span></div>
      <div class="pl-mid"><div class="pl-grid">${"<i></i>".repeat(25)}</div></div>
      <div class="pl-bottom"><div class="pl-count"><span id="plN">0</span><small>%</small></div><div class="pl-word"><span>turning lots into parks</span></div></div>`;
    document.body.append(cols, ui);
    if (lenis) lenis.stop();
    const tiles = $$(".pl-grid i", ui);
    const kinds = "hphbhbhphphpebhpbphhbhphb".split("");
    const order = [12, 6, 18, 2, 22, 8, 16, 0, 24, 4, 20, 10, 14, 1, 23, 5, 19, 3, 21, 7, 17, 9, 15, 11, 13];
    const n = $("#plN", ui);
    const state = { v: 0 };
    const tl = G.timeline();
    tl.from(".pl-word span", { yPercent: 110, duration: .8, ease: "power3.out" }, 0)
      .to(state, {
        v: 100, duration: 1.7, ease: "power2.inOut",
        onUpdate() {
          const v = Math.round(state.v);
          n.textContent = v;
          const k = Math.floor(v / 4);
          order.slice(0, k).forEach(i => tiles[i].classList.add(kinds[i] === "e" ? "h" : kinds[i]));
        }
      }, 0)
      .to(ui, { opacity: 0, y: -30, duration: .45, ease: "power2.in" }, "+=.15")
      .to($$(".pl-col", cols), { yPercent: -100, duration: .9, ease: "expo.inOut", stagger: .07 }, "-=.1")
      .add(() => { startHero(); if (lenis) lenis.start(); }, "-=.55")
      .add(() => { cols.remove(); ui.remove(); });
  };

  /* ---------- Rolling word ---------- */
  const rollWord = $("#rollWord"), roll = $("#roll");
  if (rollWord) {
    const words = ["park", "ballfield", "trail", "playground", "garden"];
    const build = (w, cls) => w.split("").map((c, k) => `<span class="ch ${cls}" style="--c:${k}">${c}</span>`).join("");
    const measure = w => {
      const m = document.createElement("span");
      m.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;padding:0 .16em 0 .04em";
      m.textContent = w; rollWord.appendChild(m);
      const W = m.getBoundingClientRect().width; m.remove(); return W;
    };
    let idx = 0;
    rollWord.innerHTML = build(words[0], "");
    const fit = () => { rollWord.style.width = measure(words[idx]) + "px"; };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
    addEventListener("resize", fit);
    if (!reduce) {
      setTimeout(() => setInterval(() => {
        if (document.hidden) return;
        idx = (idx + 1) % words.length;
        const next = words[idx];
        $$(".ch", rollWord).forEach(c => c.classList.add("out"));
        roll.classList.add("bump");
        setTimeout(() => {
          rollWord.style.width = measure(next) + "px";
          rollWord.innerHTML = build(next, "pre");
          void rollWord.offsetWidth;
          $$(".ch", rollWord).forEach(c => c.classList.remove("pre"));
          setTimeout(() => roll.classList.remove("bump"), 420);
        }, 430);
      }, 2400), 2600);
    }
  }

  /* ---------- Cursor ---------- */
  if (fine && !reduce) {
    const dot = document.createElement("div"); dot.className = "cur-dot";
    const ring = document.createElement("div"); ring.className = "cur-ring"; ring.innerHTML = "<span></span>";
    document.body.append(dot, ring);
    const lbl = ring.firstChild;
    let mx = -100, my = -100, rx = -100, ry = -100;
    addEventListener("pointermove", e => {
      mx = e.clientX; my = e.clientY;
      root.classList.add("has-cursor");
      dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
    }, { passive: true });
    document.addEventListener("pointerleave", () => root.classList.remove("has-cursor"));
    addEventListener("pointerdown", () => ring.classList.add("down"));
    addEventListener("pointerup", () => ring.classList.remove("down"));
    const loop = () => {
      rx += (mx - rx) * .18; ry += (my - ry) * .18;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener("pointerover", e => {
      const t = e.target;
      const labelled = t.closest("#ba") ? "Drag" : t.closest(".step, .concept") ? "View" : "";
      const hov = !labelled && t.closest("a, button, label, input[type=radio] + label, .cnode");
      ring.classList.toggle("label", !!labelled);
      ring.classList.toggle("hover", !!hov);
      lbl.textContent = labelled;
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (fine && !reduce) {
    $$(".btn, .menu-btn, .brand").forEach(b => {
      b.addEventListener("pointermove", e => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * .28, y = (e.clientY - r.top - r.height / 2) * .38;
        b.style.translate = `${x}px ${y}px`;
      });
      b.addEventListener("pointerleave", () => {
        b.style.transition = "translate .6s cubic-bezier(.34,1.56,.64,1), transform .35s, box-shadow .35s, background-color .25s";
        b.style.translate = "0 0";
        setTimeout(() => (b.style.transition = ""), 600);
      });
    });
  }

  /* ---------- Spotlight cards ---------- */
  $$(".panel, .proof-card, .concept, .split-card, .inv, .pw-ui, .donate-card").forEach(c => {
    c.classList.add("spot");
    c.addEventListener("pointermove", e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--sx", e.clientX - r.left + "px");
      c.style.setProperty("--sy", e.clientY - r.top + "px");
    });
  });

  /* ---------- Hero tilt + topo parallax (mouse) ---------- */
  const mapFig = $(".hero-map"), mapCard = $(".map-card"), topo = $("#topo");
  let tilt = null;
  if (mapFig && mapCard) {
    tilt = document.createElement("div");
    tilt.className = "tilt";
    mapFig.insertBefore(tilt, mapCard); tilt.appendChild(mapCard);
  }
  if (fine && !reduce && tilt && G) {
    const rotX = G.quickTo(tilt, "rotationX", { duration: .8, ease: "power3" });
    const rotY = G.quickTo(tilt, "rotationY", { duration: .8, ease: "power3" });
    const tx = topo ? G.quickTo(topo, "x", { duration: 1.6, ease: "power3" }) : null;
    const ty = topo ? G.quickTo(topo, "y", { duration: 1.6, ease: "power3" }) : null;
    $(".hero").addEventListener("pointermove", e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      rotY(nx * 14); rotX(-ny * 12);
      if (tx) { tx(nx * -40); ty(ny * -30); }
    });
    $(".hero").addEventListener("pointerleave", () => { rotX(0); rotY(0); });
  }

  /* ---------- Marquee: scroll-velocity driven ---------- */
  const track = $(".marquee-track");
  if (track && !reduce && G) {
    track.classList.add("js");
    let x = 0, dir = -1, boost = 0, lastY = scrollY, half = 0;
    const measure = () => { half = track.scrollWidth / 2; };
    measure(); addEventListener("resize", measure);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(measure);
    const setX = G.quickSetter(track, "x", "px");
    const setSkew = G.quickSetter(track, "skewX", "deg");
    let skew = 0;
    G.ticker.add((t, dt) => {
      const y = scrollY, v = y - lastY; lastY = y;
      if (v) dir = v > 0 ? -1 : 1;
      boost += (Math.min(Math.abs(v), 80) * .9 - boost) * .1;
      x += dir * (0.9 + boost) * (dt / 16.7);
      if (half) { if (x <= -half) x += half; if (x > 0) x -= half; }
      skew += ((dir * -Math.min(boost, 40)) * .25 - skew) * .12;
      setX(x); setSkew(skew);
    });
    $(".marquee").addEventListener("pointerenter", () => (boost = -0.8));
  }

  /* ---------- Text scramble on eyebrows ---------- */
  const CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#%";
  const scramble = el => {
    const final = el.dataset.final || (el.dataset.final = el.textContent);
    let f = 0; const total = 22;
    el.classList.add("scr");
    const step = () => {
      el.textContent = final.split("").map((c, i) => {
        if (c === " " || i < (f / total) * final.length) return c;
        return CH[(i * 7 + f * 3) % CH.length];
      }).join("");
      if (++f <= total) requestAnimationFrame(step); else el.textContent = final;
    };
    step();
  };
  if (!reduce) {
    const sio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { scramble(e.target); sio.unobserve(e.target); } }), { threshold: .6 });
    $$(".section-head .eyebrow, .pw-copy .eyebrow, .donate-copy .eyebrow").forEach(el => {
      if (el.children.length) return;
      sio.observe(el);
    });
  }

  /* ---------- Split headings into masked words ---------- */
  const splitWords = el => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const parts = n.nodeValue.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            const m = document.createElement("span"); m.className = "wm";
            const i = document.createElement("span"); i.className = "wi"; i.textContent = p;
            m.appendChild(i); frag.appendChild(m);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.matches("sup, br")) walk(n);
      });
    };
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    walk(el);
    $$(".wm", el).forEach(w => w.setAttribute("aria-hidden", "true"));
  };

  /* ---------- Scroll choreography (GSAP) ---------- */
  const scrollFx = () => {
    if (!G || !ST || reduce) return;
    $$(".split-card, .proof-card, #ba, .pw-ui").forEach(el => el.classList.add("gsap-own"));

    // headings: words rise
    $$("main h2:not(#stTitle), .quote-text").forEach(h => {
      if (h.id === "quoteText") return;
      splitWords(h);
      G.from($$(".wi", h), {
        yPercent: 115, rotate: 4, duration: 1.1, ease: "expo.out", stagger: .045,
        scrollTrigger: { trigger: h, start: "top 88%", once: true }
      });
    });

    // hero scroll-out
    G.to(".hero-copy", { yPercent: -14, opacity: .25, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    if (tilt) G.to(tilt, { yPercent: 18, scale: .92, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    if (topo) G.to(topo, { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

    // dark sections open up like a window
    $$(".problem, .pw, .donate").forEach(sec => {
      G.fromTo(sec, { clipPath: "inset(0% 5% 0% 5% round 48px)" }, {
        clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none",
        scrollTrigger: { trigger: sec, start: "top bottom", end: "top 25%", scrub: .6 }
      });
    });

    // quote scales in
    G.fromTo(".quote blockquote", { scale: .86 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".quote", start: "top bottom", end: "center center", scrub: .6 } });

    // big numbers drift (parallax)
    $$(".panel .big, .proof-card .big").forEach((b, i) => {
      G.fromTo(b, { y: 30 }, { y: -10, ease: "none", scrollTrigger: { trigger: b, start: "top bottom", end: "bottom top", scrub: .8 } });
    });

    // plan cycle rotates slightly with scroll
    G.fromTo(".cycle", { rotate: -12, scale: .92 }, { rotate: 0, scale: 1, ease: "none", scrollTrigger: { trigger: ".plan-grid", start: "top bottom", end: "center center", scrub: .6 } });

    // keep / sell cards slide in from opposite sides
    G.from(".split-card.keep", { xPercent: -12, rotate: -3, ease: "none", scrollTrigger: { trigger: ".split", start: "top bottom", end: "top 45%", scrub: .6 } });
    G.from(".split-card.sell", { xPercent: 12, rotate: 3, ease: "none", scrollTrigger: { trigger: ".split", start: "top bottom", end: "top 45%", scrub: .6 } });

    // Parcel Wise window tilts up into place
    G.fromTo(".pw-ui", { rotateX: 18, y: 60, transformPerspective: 1200 }, { rotateX: 0, y: 0, ease: "none", scrollTrigger: { trigger: ".pw", start: "top 85%", end: "center center", scrub: .6 } });

    // before/after grows to full bleed
    G.fromTo("#ba", { scale: .9, borderRadius: 48 }, { scale: 1, borderRadius: 28, ease: "none", scrollTrigger: { trigger: "#ba", start: "top bottom", end: "center center", scrub: .6 } });

    // proof cards fan in
    G.from(".proof-card", { y: 80, rotate: (i) => [-4, 0, 4][i] || 0, ease: "none", stagger: .08, scrollTrigger: { trigger: ".proof-grid", start: "top bottom", end: "top 55%", scrub: .6 } });

    // footer wordmark letters
    const wm = $(".wordmark");
    if (wm) {
      let k = 0;
      $$(":scope > span", wm).forEach(w => {
        const t = w.textContent; w.textContent = "";
        t.split("").forEach(c => { const s = document.createElement("span"); s.className = "wl"; s.style.setProperty("--k", k++); s.textContent = c; w.appendChild(s); });
      });
      G.from($$(".wl", wm), { yPercent: 105, rotate: 8, ease: "none", stagger: .04, scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: .7 } });
    }

    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => ST.refresh());
    addEventListener("load", () => ST.refresh());
  };

  scrollFx();
  runPreloader();
  // safety: never leave the page locked
  setTimeout(() => { startHero(); if (lenis) lenis.start(); }, 5000);
})();

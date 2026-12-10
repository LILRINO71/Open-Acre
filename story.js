/* Open Acre: "The life of one lot" (pinned, scroll-scrubbed story)
   Needs window.gsap + window.ScrollTrigger (loaded before this file).
   Falls back to stacked static cards on mobile, with reduced motion, or without GSAP. */
(() => {
  "use strict";

  const COIN_STOP = 0.9;   // coin rests at 90% of the arrow, just before the arrowhead
  const LOT_W = 300;       // plan width of the lot (matches the SVG)

  function init() {
    const root = document.getElementById("story");
    if (!root || root.dataset.stReady) return;
    root.dataset.stReady = "1";

    const art = root.querySelector(".st-art");
    const steps = Array.from(root.querySelectorAll(".st-step"));
    if (!art || steps.length !== 5) return;

    const hasGsap = () => !!(window.gsap && window.ScrollTrigger && window.gsap.matchMedia);

    /* ---------- helpers ---------- */
    const all = (el, s) => Array.from(el.querySelectorAll(s));
    const origin = (i, el) => el.getAttribute("data-o") || "0 0";

    // Moves the coin along the flow path. Returns a function so GSAP can call it from onUpdate.
    function coinMover(svg) {
      const path = svg.querySelector(".st-flow-path");
      const coin = svg.querySelector(".st-coin");
      const state = { t: COIN_STOP };
      let len = 0;
      try { len = path.getTotalLength(); } catch (e) { len = 0; }
      const place = () => {
        if (!len) return;
        const p = path.getPointAtLength(state.t * len);
        coin.setAttribute("transform", "translate(" + p.x.toFixed(1) + " " + p.y.toFixed(1) + ")");
      };
      return { state, place, coin, original: coin.getAttribute("transform") };
    }

    /* ---------- static: stacked cards, one illustration copy per stage ---------- */
    function buildStatic() {
      root.classList.add("st--static");
      const figs = steps.map((li, i) => {
        const fig = document.createElement("figure");
        fig.className = "st-card-art";
        const svg = art.cloneNode(true);
        svg.removeAttribute("aria-labelledby");
        all(svg, "[id]").forEach(n => n.removeAttribute("id"));
        const t = svg.querySelector("title");
        if (t) t.remove();
        svg.setAttribute("data-stage", String(i + 1));
        svg.setAttribute("aria-label", li.getAttribute("data-art-label") || "");
        fig.appendChild(svg);
        li.insertBefore(fig, li.firstChild);
        return fig;
      });
      const undo = () => {
        figs.forEach(f => f.remove());
        root.classList.remove("st--static");
      };
      undo.figs = figs;
      return undo;
    }

    /* ---------- mobile: small entrance animation per card ---------- */
    function animateCards(figs) {
      const gsap = window.gsap;
      figs.forEach((fig, i) => {
        const svg = fig.querySelector(".st-art");
        const q = s => all(svg, s);
        const tl = gsap.timeline({
          defaults: { ease: "power2.out", duration: 0.6 },
          scrollTrigger: { trigger: fig, start: "top 80%", toggleActions: "play none none none" }
        });
        const draw = (els, pos, dur) => tl.fromTo(els, { strokeDasharray: "1 2", strokeDashoffset: 1.02 },
          { strokeDashoffset: 0, duration: dur || 0.6, stagger: 0.06, ease: "power1.inOut" }, pos);

        if (i === 0) {
          tl.from(q(".st-tumble-roll"), { x: -46, y: -23, duration: 1.4 }, 0)
            .from(q(".st-tumble-spin"), { rotation: -330, transformOrigin: "50% 50%", duration: 1.4 }, 0)
            .from(q(".st-fp"), { scaleY: 0, transformOrigin: "50% 100%", stagger: 0.08, ease: "back.out(1.6)" }, 0.1)
            .from(q(".st-sign"), { y: 16, opacity: 0, duration: 0.5 }, 0.4);
        } else if (i === 1) {
          tl.fromTo(q(".st-scan-move"), { x: -206 }, { x: 0, duration: 1.1, ease: "power1.inOut" }, 0)
            .from(q(".st-hl"), { opacity: 0, duration: 0.4 }, 0.5);
          draw(q(".st-lead"), 0.6, 0.4);
          tl.from(q(".st-anchor"), { scale: 0, transformOrigin: "50% 50%", stagger: 0.1, ease: "back.out(3)", duration: 0.4 }, 0.6)
            .from(q(".st-chip-in"), { opacity: 0, scale: 0.6, y: 10, transformOrigin: "50% 100%", stagger: 0.1, ease: "back.out(2.4)", duration: 0.5 }, 0.7);
        } else if (i === 2) {
          tl.from(q(".st-stamp-in"), { scale: 2.6, opacity: 0, rotation: -14, transformOrigin: "50% 50%", duration: 0.6, ease: "back.out(2.2)" }, 0.1)
            .fromTo(q(".st-impact"), { visibility: "visible", scale: 0.9, opacity: 0.9, transformOrigin: "50% 50%" },
              { scale: 1.35, opacity: 0, duration: 0.6 }, 0.45);
        } else if (i === 3) {
          tl.from(q(".st-grass"), { scaleX: 0, transformOrigin: "100% 50%", duration: 0.6, ease: "power2.inOut" }, 0)
            .from(q(".st-plaza"), { opacity: 0, duration: 0.4 }, 0.1);
          draw(q(".st-park .st-draw"), 0.3, 0.7);
          tl.from(q(".st-tree, .st-pop"), { scale: 0, svgOrigin: origin, stagger: 0.04, duration: 0.5, ease: "back.out(1.8)" }, 0.4)
            .from(q(".st-shop"), { y: 150, stagger: 0.1, duration: 0.6, ease: "power3.out" }, 0.4)
            .from(q(".st-awn"), { scaleY: 0, transformOrigin: "50% 0%", stagger: 0.08, duration: 0.4, ease: "back.out(2)" }, 0.85);
        } else {
          const mover = coinMover(svg);
          draw(q(".st-flow-path"), 0, 0.8);
          tl.from(q(".st-arrowhead"), { scale: 0, transformOrigin: "50% 50%", duration: 0.3, ease: "back.out(3)" }, 0.75)
            .fromTo(mover.state, { t: 0 }, { t: COIN_STOP, duration: 1.1, ease: "power1.inOut", onUpdate: mover.place }, 0.15)
            .from(q(".st-coin-spin"), { scale: 0.3, duration: 0.4, ease: "back.out(2)" }, 0.15)
            .from(q(".st-next"), { y: 18, opacity: 0, duration: 0.6 }, 0)
            .from(q(".st-nextlabel-in"), { scale: 0.6, opacity: 0, transformOrigin: "50% 50%", ease: "back.out(2.4)", duration: 0.4 }, 1.1);
          const pulse = buildNextPulse(svg);
          window.ScrollTrigger.create({ trigger: fig, start: "top bottom", end: "bottom top", onToggle: self => self.isActive ? pulse.play() : pulse.pause() });
        }
      });
    }

    function buildNextPulse(svg) {
      const gsap = window.gsap;
      const rings = all(svg, ".st-pulse");
      gsap.set(rings, { visibility: "visible", opacity: 0, transformOrigin: "50% 50%" });
      const tl = gsap.timeline({ repeat: -1, paused: true });
      rings.forEach((r, k) => {
        tl.fromTo(r, { scale: 1, opacity: 0.9 }, { scale: 1.55, opacity: 0, duration: 1.6, ease: "power1.out" }, k * 0.8);
      });
      tl.fromTo(svg.querySelector(".st-next-dash"), { strokeDashoffset: 0 }, { strokeDashoffset: -22, duration: 1.6, ease: "none" }, 0);
      return tl;
    }

    /* ---------- desktop: pinned + scrubbed ---------- */
    function buildPinned() {
      const gsap = window.gsap;
      root.classList.add("st--pin");
      art.setAttribute("data-stage", "live");
      const q = s => all(art, s);
      const q1 = s => art.querySelector(s);
      const mover = coinMover(art);

      const dotsFill = all(root, ".st-dot-fill");
      const dotsLabel = all(root, ".st-dot-label");
      const strip = root.querySelector(".st-count-strip");
      const railFill = root.querySelector(".st-rail-fill");

      /* initial state = stage 1 */
      gsap.set(steps.slice(1), { opacity: 0, y: 28 });
      gsap.set(dotsFill[0], { scale: 1 });
      gsap.set(dotsLabel[0], { opacity: 1 });
      gsap.set(q(".st-draw"), { strokeDasharray: "1 2", strokeDashoffset: 1.02 });
      gsap.set([q1(".st-scan"), q1(".st-hl"), q1(".st-split"), q1(".st-park"), q1(".st-flow"), q1(".st-flow-glow")], { opacity: 0 });
      gsap.set(q1(".st-scan-move"), { x: -10 });
      gsap.set(q(".st-chip-in"), { opacity: 0, scale: 0.6, y: 10, transformOrigin: "50% 100%" });
      gsap.set(q(".st-anchor"), { opacity: 0, scale: 0, transformOrigin: "50% 50%" });
      gsap.set(q1(".st-stamp-in"), { opacity: 0, scale: 2.6, rotation: -14, transformOrigin: "50% 50%" });
      gsap.set(q1(".st-impact"), { opacity: 0, scale: 0.9, transformOrigin: "50% 50%" });
      gsap.set(q(".st-fp"), { transformOrigin: "50% 100%" });
      gsap.set(q1(".st-grass"), { scaleX: 0, transformOrigin: "100% 50%" });
      gsap.set([q1(".st-pitch"), q1(".st-lip")], { opacity: 0 });
      gsap.set(q1(".st-play"), { opacity: 0, scale: 0, transformOrigin: "50% 50%" });
      gsap.set(q(".st-plaza"), { opacity: 0 });
      gsap.set(q(".st-tree, .st-pop"), { opacity: 0, scale: 0, svgOrigin: origin });
      gsap.set(q(".st-shop"), { y: 150 });
      gsap.set(q(".st-shopshadow"), { opacity: 0 });
      gsap.set(q(".st-awn"), { scaleY: 0, transformOrigin: "50% 0%" });
      gsap.set(q1(".st-next"), { opacity: 0, y: 24 });
      gsap.set(q1(".st-sold-in"), { opacity: 0, scale: 0.7, transformOrigin: "0% 50%" });
      gsap.set(q1(".st-flowlabel"), { opacity: 0 });
      gsap.set(q1(".st-arrowhead"), { scale: 0, transformOrigin: "50% 50%" });
      gsap.set(mover.coin, { opacity: 0 });
      gsap.set(q1(".st-coin-spin"), { scale: 0.3, transformOrigin: "50% 50%" });
      gsap.set(q1(".st-nextlabel-in"), { opacity: 0, scale: 0.6, transformOrigin: "50% 50%" });
      gsap.set(q(".st-hl-pulse"), { opacity: 0, transformOrigin: "50% 50%" });
      mover.state.t = 0;
      mover.place();

      /* ambient loops, only running while their stage is on screen */
      const hlPulse = gsap.fromTo(q(".st-hl-pulse"), { scale: 1, opacity: 0.9 },
        { scale: 1.12, opacity: 0, duration: 1.4, ease: "power1.out", repeat: -1, paused: true });
      const nextPulse = buildNextPulse(art);
      const loop = (tw, on) => { if (on && tw.paused()) tw.play(); else if (!on && !tw.paused()) tw.pause(); };

      const tl = gsap.timeline({
        defaults: { ease: "power2.out", duration: 0.5 },
        onUpdate() {
          const t = tl.time();
          loop(hlPulse, t > 2.9 && t < 4.3);
          loop(nextPulse, t > 9.05);
        },
        scrollTrigger: {
          trigger: root.querySelector(".st-pin"),
          pin: true,
          start: "top top",
          end: "+=400%",
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true
        }
      });

      /* captions, counter, dots: swap around t = 2, 4, 6, 8 */
      [2, 4, 6, 8].forEach((b, k) => {
        tl.to(steps[k], { opacity: 0, y: -24, duration: 0.35, ease: "power2.in" }, b - 0.4)
          .to(steps[k + 1], { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, b - 0.02)
          .to(strip, { yPercent: -20 * (k + 1), duration: 0.5, ease: "power3.inOut" }, b - 0.3)
          .to(dotsFill[k + 1], { scale: 1, duration: 0.3, ease: "back.out(3)" }, b - 0.1)
          .to(dotsLabel[k + 1], { opacity: 1, duration: 0.3 }, b - 0.1)
          .to(dotsLabel[k], { opacity: 0.55, duration: 0.3 }, b - 0.1);
      });
      tl.to(railFill, { scaleY: 1, duration: 8, ease: "none" }, 0);

      /* 1. empty lot: tumbleweeds drift */
      q(".st-tumble-roll").forEach((el, k) => {
        const d = [34, 22, 28][k] || 26;
        tl.to(el, { x: d, y: d / 2, duration: 1.7, ease: "none" }, 0);
      });
      tl.to(q(".st-tumble-spin"), { rotation: 300, transformOrigin: "50% 50%", duration: 1.7, ease: "none" }, 0);

      /* 2. Parcel Wise scan */
      tl.to(q1(".st-scan"), { opacity: 1, duration: 0.15 }, 2.0)
        .to(q1(".st-scan-move"), { x: LOT_W + 10, duration: 1.2, ease: "power1.inOut" }, 2.0)
        .to(q1(".st-scan"), { opacity: 0, duration: 0.2 }, 3.1)
        .to(q1(".st-hl"), { opacity: 1, duration: 0.3 }, 2.85)
        .to(q(".st-lead"), { strokeDashoffset: 0, duration: 0.35, stagger: 0.12, ease: "power1.inOut" }, 3.0)
        .to(q(".st-anchor"), { opacity: 1, scale: 1, duration: 0.3, stagger: 0.12, ease: "back.out(3)" }, 3.0)
        .to(q(".st-chip-in"), { opacity: 1, scale: 1, y: 0, duration: 0.4, stagger: 0.12, ease: "back.out(2.4)" }, 3.1);

      /* 3. bought: chips out, stamp down, fence down */
      tl.to(q(".st-chip-in"), { opacity: 0, y: -8, scale: 0.92, duration: 0.25, stagger: 0.04, ease: "power2.in" }, 3.85)
        .to([q(".st-lead"), q(".st-anchor")], { opacity: 0, duration: 0.25 }, 3.85)
        .to(q1(".st-hl"), { opacity: 0, duration: 0.3 }, 4.1)
        .to(q1(".st-stamp-in"), { opacity: 1, scale: 1, rotation: 0, duration: 0.55, ease: "back.out(2.2)" }, 4.2)
        .to(q1(".st-impact"), { opacity: 0.9, duration: 0.05 }, 4.55)
        .to(q1(".st-impact"), { scale: 1.4, opacity: 0, duration: 0.5, ease: "power2.out" }, 4.6)
        .to(q(".st-fp"), { scaleY: 0, opacity: 0, duration: 0.45, stagger: 0.08, ease: "power2.in" }, 4.85)
        .to(q1(".st-sign"), { y: 16, opacity: 0, duration: 0.35, ease: "power2.in" }, 4.9);

      /* 4. split: park (60%) + shops (40%) */
      tl.to(q1(".st-stamp-in"), { opacity: 0, scale: 0.86, duration: 0.3, ease: "power2.in" }, 5.9)
        .to(q1(".st-outline"), { opacity: 0, duration: 0.25 }, 6.0)
        .to(q1(".st-split"), { opacity: 1, duration: 0.05 }, 6.05)
        .to(q1(".st-split"), { strokeDashoffset: 0, duration: 0.4, ease: "power2.inOut" }, 6.05)
        .to(q(".st-tumble"), { opacity: 0, duration: 0.25 }, 6.2)
        .to(q1(".st-half-a"), { x: -7, y: -3.5, duration: 0.35, ease: "power3.out" }, 6.45)
        .to(q1(".st-half-b"), { x: 7, y: 3.5, duration: 0.35, ease: "power3.out" }, 6.45)
        .to(q1(".st-split"), { opacity: 0, duration: 0.2 }, 6.6)
        .to(q(".st-dry"), { opacity: 0, duration: 0.3 }, 6.5)
        .to(q1(".st-park"), { opacity: 1, duration: 0.05 }, 6.55)
        .to(q1(".st-grass"), { scaleX: 1, duration: 0.45, ease: "power2.inOut" }, 6.6)
        .to(q(".st-plaza"), { opacity: 1, duration: 0.35 }, 6.7)
        .to(q1(".st-lip"), { opacity: 1, duration: 0.2 }, 6.8)
        .to(q1(".st-pitch"), { opacity: 1, duration: 0.3 }, 6.9)
        .to(q(".st-field .st-draw"), { strokeDashoffset: 0, duration: 0.5, stagger: 0.06, ease: "power1.inOut" }, 7.0)
        .to(q(".st-paths .st-draw"), { strokeDashoffset: 0, duration: 0.5, ease: "power1.inOut" }, 7.05)
        .to(q1(".st-play"), { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, 7.2)
        .to(q(".st-tree, .st-pop"), { opacity: 1, scale: 1, duration: 0.45, stagger: 0.04, ease: "back.out(1.8)" }, 7.1)
        .to(q(".st-shop"), { y: 0, duration: 0.5, stagger: 0.1, ease: "power3.out" }, 7.15)
        .to(q(".st-shopshadow"), { opacity: 0.28, duration: 0.3 }, 7.45)
        .to(q(".st-awn"), { scaleY: 1, duration: 0.35, stagger: 0.08, ease: "back.out(2)" }, 7.55);

      /* 5. the margin travels to the next lot */
      tl.to(q1(".st-next"), { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, 8.0)
        .to(q1(".st-sold-in"), { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, 8.05)
        .to([q1(".st-flow"), q1(".st-flow-glow")], { opacity: 1, duration: 0.05 }, 8.1)
        .to(q1(".st-flow-path"), { strokeDashoffset: 0, duration: 0.7, ease: "power1.inOut" }, 8.15)
        .to(q1(".st-flowlabel"), { opacity: 1, duration: 0.3 }, 8.35)
        .to(q1(".st-arrowhead"), { scale: 1, duration: 0.25, ease: "back.out(3)" }, 8.8)
        .to(mover.coin, { opacity: 1, duration: 0.1 }, 8.3)
        .to(q1(".st-coin-spin"), { scale: 1, duration: 0.3, ease: "back.out(2)" }, 8.3)
        .to(mover.state, { t: COIN_STOP, duration: 0.9, ease: "power1.inOut", onUpdate: mover.place }, 8.3)
        .to(q1(".st-nextlabel-in"), { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2.4)" }, 9.15)
        .to({}, { duration: 0.01 }, 10); // hold on the last stage

      return () => {
        hlPulse.kill();
        nextPulse.kill();
        mover.coin.setAttribute("transform", mover.original);
        art.setAttribute("data-stage", "5");
        root.classList.remove("st--pin");
      };
    }

    /* ---------- wiring ---------- */
    function setup() {
      const gsap = window.gsap;
      gsap.registerPlugin(window.ScrollTrigger);
      const mm = gsap.matchMedia();
      mm.add({ desk: "(min-width: 900px)", mob: "(max-width: 899.98px)", reduce: "(prefers-reduced-motion: reduce)" }, ctx => {
        const { desk, reduce } = ctx.conditions;
        if (reduce) return buildStatic();
        if (!desk) {
          const undo = buildStatic();
          animateCards(undo.figs);
          return undo;
        }
        return buildPinned();
      });
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => window.ScrollTrigger.refresh());
      }
    }

    if (hasGsap()) {
      setup();
    } else {
      // No GSAP (yet): show the readable static version, upgrade if it arrives by window load.
      const undo = buildStatic();
      if (document.readyState !== "complete") {
        window.addEventListener("load", () => {
          if (hasGsap()) { undo(); setup(); }
        }, { once: true });
      }
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

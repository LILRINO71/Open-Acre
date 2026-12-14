/* Open Acre: the five sections in the top bar. Glides to a section and marks the current one. */
(() => {
  const pages = [...document.querySelectorAll(".page")];
  const links = [...document.querySelectorAll(".nav-links li:not(.nav-donate-mobile) a")];
  const nav = document.getElementById("nav");
  const fullScreen = el => el.matches(".page") && el !== pages[0];

  /* ---------- Current section ---------- */
  const mark = () => {
    const line = innerHeight * .4;
    let now = pages[0];
    pages.forEach(p => { if (p.getBoundingClientRect().top <= line) now = p; });
    links.forEach(a => {
      const on = a.getAttribute("href") === "#" + now.id;
      if (on === a.classList.contains("active")) return;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  };
  let waiting = false;
  const later = () => { if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; mark(); }); } };
  addEventListener("scroll", later, { passive: true });
  addEventListener("resize", later);

  /* ---------- Go to a section ---------- */
  const topOf = el => el === pages[0] || el.id === "top" ? 0
    : el.getBoundingClientRect().top + scrollY - (fullScreen(el) ? nav.offsetHeight - 2 : nav.offsetHeight + 12);
  const go = (el, instant) => {
    const l = window.openAcreLenis, y = topOf(el);
    if (l) { l.resize(); l.scrollTo(y, instant ? { immediate: true, force: true } : { duration: 1.4, force: true }); }
    else scrollTo({ top: y, behavior: instant ? "instant" : "smooth" });
  };

  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains("skip")) return;
    const el = document.getElementById(a.getAttribute("href").slice(1));
    if (!el) return;
    e.preventDefault();
    go(el);
    if (location.hash !== "#" + el.id) history.pushState(null, "", "#" + el.id);
    // keyboard users carry on from the section they jumped to
    if (!el.matches("a, button, input, [tabindex]")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  });

  /* ---------- Back button, and links straight to a section ---------- */
  const fromHash = () => { const el = document.getElementById(location.hash.slice(1)); go(el || pages[0], true); };
  addEventListener("popstate", fromHash);
  if (location.hash) {
    // the pinned scenes change the page length, so wait until they are measured
    const ready = document.fonts ? document.fonts.ready : Promise.resolve();
    addEventListener("load", () => ready.then(() => setTimeout(fromHash, 60)));
  }
  mark();
})();

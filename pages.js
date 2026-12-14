/* Open Acre: shows one of the five pages at a time, using the #name in the address */
(() => {
  const pages = [...document.querySelectorAll(".page")];
  const links = [...document.querySelectorAll(".nav-links a")];
  const nav = document.getElementById("nav");
  const main = document.getElementById("main");
  const started = new Set();
  let current = null;

  const jump = y => {
    const l = window.openAcreLenis;
    if (l) l.scrollTo(y, { immediate: true, force: true });
    window.scrollTo({ top: y, behavior: "instant" });
  };
  const topOf = el => el.getBoundingClientRect().top + scrollY - 70;

  // motion for a page starts the first time it is shown
  const start = page => {
    if (!started.has(page)) {
      started.add(page);
      if (page.querySelector("#story") && window.openAcreStory) window.openAcreStory();
      if (window.openAcreFx) window.openAcreFx(page);
    }
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    if (window.openAcreLenis) window.openAcreLenis.resize();   // the new page has a new length
  };

  const show = (id, byUser) => {
    const target = document.getElementById(id) || pages[0];
    // sources and the footer sit under every page, so they keep the current page
    const page = target.closest(".page") || current || pages[0];
    const changed = page !== current;
    if (changed) {
      current = page;
      pages.forEach(p => p.classList.toggle("is-current", p === page));
      links.forEach(a => {
        const on = a.getAttribute("href") === "#" + page.id;
        a.classList.toggle("active", on);
        if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
      jump(0);
      start(page);
      if (byUser) main.focus({ preventScroll: true });
    }
    if (target === page) { if (!changed) glide(0); }
    else if (changed) jump(topOf(target));
    else glide(topOf(target));
    nav.classList.remove("hidden");
  };

  const glide = y => {
    const l = window.openAcreLenis;
    if (l) l.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y });
  };

  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains("skip")) return;
    e.preventDefault();
    if (a.hasAttribute("data-top")) { glide(0); return; }
    const id = a.getAttribute("href").slice(1);
    if (location.hash === "#" + id) show(id, true);
    else { fromClick = true; location.hash = id; }
  });
  let fromClick = false;
  addEventListener("hashchange", () => { show(location.hash.slice(1), fromClick); fromClick = false; });

  show(location.hash.slice(1) || "home", false);
})();

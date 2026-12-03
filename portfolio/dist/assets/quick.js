(() => {
  const menu = document.querySelector("[data-quick-menu]");
  const header = document.querySelector(".quick-header");
  const language = document.querySelector("[data-quick-language]");
  const form = document.querySelector("[data-contact-form]");
  const alternatePage = language.getAttribute("href");
  const navLinks = [...header.querySelectorAll("[data-section-nav] a")];
  const sections = [...document.querySelectorAll("main > section[id]")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const rtl = document.documentElement.dir === "rtl";
  const routes = new Map();
  let currentSection;
  let scrollFrame = 0;

  function syncLanguageLink() {
    language.href = alternatePage + location.hash;
  }

  for (const switcher of document.querySelectorAll("[data-switcher]")) {
    const controls = switcher.querySelector("[data-switcher-controls]");
    const tabs = [...controls.querySelectorAll("button")];
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));
    let selected;
    let transition;

    function select(index, animate = false) {
      if (selected === index) return;
      transition?.cancel();
      selected = index;
      for (const [position, tab] of tabs.entries()) {
        const active = index === position;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[position].hidden = !active;
        if (!active) for (const video of panels[position].querySelectorAll("video")) video.pause();
      }
      if (animate && !reducedMotion.matches) {
        transition = panels[index].animate(
          [{ opacity: .65, transform: `translateX(${rtl ? -12 : 12}px)` }, { opacity: 1, transform: "none" }],
          { duration: 240, easing: "cubic-bezier(.2,.7,.25,1)" }
        );
      }
    }

    controls.setAttribute("role", "tablist");
    for (const [index, tab] of tabs.entries()) {
      const panel = panels[index];
      tab.id = `${panel.id}-tab`;
      tab.setAttribute("role", "tab");
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      panel.tabIndex = 0;
      routes.set(panel.id, () => select(index));
      tab.addEventListener("click", () => select(index, true));
    }
    controls.addEventListener("keydown", event => {
      const directions = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 };
      let index;
      if (event.key === "Home") index = 0;
      else if (event.key === "End") index = tabs.length - 1;
      else if (Object.hasOwn(directions, event.key)) index = (selected + directions[event.key] + tabs.length) % tabs.length;
      else return;
      event.preventDefault();
      select(index, true);
      tabs[index].focus();
    });
    select(0);
    controls.hidden = false;
    switcher.dataset.enhanced = "";
  }

  function revealAnchor(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    const study = target.closest(".quick-study");
    if (study) study.open = true;
    routes.get(target.id)?.();
    return target;
  }

  function updateSection() {
    scrollFrame = 0;
    const anchorOffset = parseFloat(getComputedStyle(sections[0]).scrollMarginBlockStart);
    const marker = Math.max(header.getBoundingClientRect().bottom + 24, anchorOffset + 2);
    let active = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top > marker) break;
      active = section;
    }
    if (active === currentSection) return;
    currentSection = active;
    for (const link of navLinks) {
      if (link.hash === `#${active.id}`) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  function scheduleSectionUpdate() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateSection);
  }

  syncLanguageLink();
  const initialTarget = revealAnchor(location.hash);
  if (initialTarget?.matches("[data-panel], .quick-study")) initialTarget.scrollIntoView({ behavior: "instant" });
  scheduleSectionUpdate();
  window.addEventListener("scroll", scheduleSectionUpdate, { passive: true });
  window.addEventListener("resize", scheduleSectionUpdate);
  window.addEventListener("hashchange", () => {
    syncLanguageLink();
    const target = revealAnchor(location.hash);
    if (target?.matches("[data-panel], .quick-study")) target.scrollIntoView();
    scheduleSectionUpdate();
  });
  document.querySelector(".quick-page").addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    revealAnchor(link.hash);
  });

  menu.addEventListener("click", event => {
    if (event.target.closest("a")) menu.open = false;
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });

  for (const details of document.querySelectorAll(".quick-page details:has(video)")) {
    details.addEventListener("toggle", () => {
      if (!details.open) {
        for (const video of details.querySelectorAll("video")) video.pause();
      }
    });
  }

  form.hidden = false;
  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    const subject = encodeURIComponent(data.get("name"));
    const body = encodeURIComponent(`${data.get("message")}\r\n\r\n${data.get("name")}\r\n${data.get("email")}`);
    location.href = `mailto:${form.dataset.email}?subject=${subject}&body=${body}`;
  });
})();

(() => {
  const menu = document.querySelector("[data-quick-menu]");
  const header = document.querySelector(".quick-header");
  const language = document.querySelector("[data-quick-language]");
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
      const direction = index < selected ? -1 : 1;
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
          [{ opacity: .65, transform: `translateX(${direction * (rtl ? -8 : 8)}px)` }, { opacity: 1, transform: "none" }],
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

  for (const button of document.querySelectorAll("[data-play-feature]")) {
    const video = button.closest(".quick-feature").querySelector("video");
    button.hidden = false;
    button.addEventListener("click", () => {
      video.focus({ preventScroll: true });
      video.play().catch(() => {});
    });
  }

  const digits = new Intl.NumberFormat(rtl ? "ar-u-nu-arab" : "en");
  for (const carousel of document.querySelectorAll("[data-carousel]")) {
    const track = carousel.querySelector("[data-carousel-track]");
    const count = carousel.querySelector("[data-carousel-count]");
    const [previous, next] = carousel.querySelectorAll("[data-carousel-step]");
    const images = [...track.children];
    const gotos = [...carousel.querySelectorAll("[data-carousel-goto]")];
    let current = -1;
    let frame = 0;

    function nearest() {
      const bounds = track.getBoundingClientRect();
      const center = bounds.left + bounds.width / 2;
      let best = 0;
      let distance = Infinity;
      for (const [index, image] of images.entries()) {
        const rect = image.getBoundingClientRect();
        const gap = Math.abs(rect.left + rect.width / 2 - center);
        if (gap < distance) [best, distance] = [index, gap];
      }
      return best;
    }

    function update() {
      frame = 0;
      const index = nearest();
      if (index === current) return;
      current = index;
      const position = digits.format(index + 1);
      const total = digits.format(images.length);
      if (count) count.textContent = rtl ? `${position} من ${total}` : `${position} of ${total}`;
      for (const [step, button] of gotos.entries()) {
        if (step === index) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
      }
      previous.setAttribute("aria-disabled", String(index === 0));
      next.setAttribute("aria-disabled", String(index === images.length - 1));
    }

    function go(index) {
      const target = images[Math.max(0, Math.min(images.length - 1, index))];
      const offset = target.getBoundingClientRect().left - track.getBoundingClientRect().left;
      track.scrollBy({ left: offset, behavior: reducedMotion.matches ? "instant" : "smooth" });
    }

    for (const button of [previous, next]) {
      button.addEventListener("click", () => {
        if (button.getAttribute("aria-disabled") === "true") return;
        go(nearest() + Number(button.dataset.carouselStep));
      });
    }
    for (const [step, button] of gotos.entries()) button.addEventListener("click", () => go(step));
    carousel.querySelector("[data-carousel-gotos]")?.removeAttribute("hidden");
    track.addEventListener("keydown", event => {
      const steps = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 };
      if (event.key === "Home") go(0);
      else if (event.key === "End") go(images.length - 1);
      else if (Object.hasOwn(steps, event.key)) go(nearest() + steps[event.key]);
      else return;
      event.preventDefault();
    });
    track.addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(() => { current = -1; update(); }).observe(track);
    }
    carousel.querySelector("[data-carousel-controls]").hidden = false;
    carousel.dataset.enhanced = "";
    update();
  }

  const folderLinks = [...document.querySelectorAll(".quick-folder")];
  const folderTrack = document.querySelector(".quick-folders");
  const dialog = document.querySelector("[data-project-dialog]");
  const dialogClose = dialog.querySelector("[data-project-close]");
  const nativeDialog = typeof dialog.showModal === "function";
  const projectIndex = document.querySelector(".quick-projects");
  const dialogContent = dialog.querySelector("[data-project-dialog-content]");
  const projectEntries = new Map();
  let activeProject;
  let projectTrigger;
  let folderFrame = 0;

  function updateFolderBow() {
    folderFrame = 0;
    const track = folderTrack.getBoundingClientRect();
    const center = track.left + track.width / 2;
    const depth = Math.min(42, track.width * .085);
    for (const folder of folderLinks) {
      const bounds = folder.getBoundingClientRect();
      const distance = Math.min(1, Math.abs(bounds.left + bounds.width / 2 - center) / (track.width / 2));
      folder.style.setProperty("--folder-curve", `${depth * distance ** 2}px`);
    }
  }

  function scheduleFolderBow() {
    if (!folderFrame) folderFrame = requestAnimationFrame(updateFolderBow);
  }

  function centerFolder(folder) {
    const track = folderTrack.getBoundingClientRect();
    const bounds = folder.getBoundingClientRect();
    const offset = bounds.left + bounds.width / 2 - (track.left + track.width / 2);
    folderTrack.scrollLeft += offset;
    updateFolderBow();
  }

  folderTrack.addEventListener("scroll", scheduleFolderBow, { passive: true });
  folderTrack.addEventListener("focusin", event => {
    const folder = event.target.closest(".quick-folder");
    if (!folder?.matches(":focus-visible")) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== folder) return;
      const track = folderTrack.getBoundingClientRect();
      const bounds = folder.getBoundingClientRect();
      if (bounds.left < track.left + 6 || bounds.right > track.right - 6) centerFolder(folder);
    });
  });
  if (typeof ResizeObserver === "function") new ResizeObserver(scheduleFolderBow).observe(folderTrack);
  else window.addEventListener("resize", scheduleFolderBow);
  const folderStride = folderLinks[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(folderTrack).columnGap) || 0);
  const centerIndex = folderStride > 0 ? Math.round(folderTrack.clientWidth / (2 * folderStride)) : 0;
  centerFolder(folderLinks[Math.min(centerIndex, folderLinks.length - 1)]);

  for (const folder of folderLinks) {
    const article = document.getElementById(folder.hash.slice(1));
    projectEntries.set(folder.hash, { article, folder });
    for (const section of article.querySelectorAll("[data-project-route]")) {
      projectEntries.set(`#${section.id}`, { article, folder, section });
    }
    folder.setAttribute("aria-haspopup", "dialog");
  }
  projectIndex.dataset.dialogReady = "";
  dialog.toggleAttribute("data-fallback", !nativeDialog);

  function hideProject(restoreFocus) {
    if (!activeProject) return;
    for (const video of dialogContent.querySelectorAll("video")) video.pause();
    if (nativeDialog) dialog.close();
    else dialog.removeAttribute("open");
    document.documentElement.classList.remove("quick-project-open");
    projectIndex.append(activeProject);
    if (restoreFocus) projectTrigger.focus({ preventScroll: true });
    activeProject = undefined;
    projectTrigger = undefined;
  }

  function closeProject() {
    if (history.state?.quickProject) {
      history.back();
    } else {
      history.replaceState(history.state, "", "#work");
      syncLanguageLink();
      revealAnchor(location.hash);
    }
  }

  function restoreDialogFocus() {
    requestAnimationFrame(() => {
      if (activeProject && !dialog.contains(document.activeElement)) {
        dialogClose.focus({ preventScroll: true });
      }
    });
  }

  dialogClose.addEventListener("click", closeProject);
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    closeProject();
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) closeProject();
  });
  if (!nativeDialog) {
    document.addEventListener("click", event => {
      if (activeProject && !dialog.contains(event.target) && !event.defaultPrevented) closeProject();
    });
    document.addEventListener("focusin", restoreDialogFocus);
    document.addEventListener("keydown", event => {
      if (!activeProject || event.key !== "Escape") return;
      event.preventDefault();
      closeProject();
    });
  }

  function revealAnchor(hash, trigger) {
    const entry = projectEntries.get(hash);
    for (const link of folderLinks) {
      if (link === entry?.folder || link.hash === hash) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    if (entry) {
      if (entry.article !== activeProject) {
        hideProject(false);
        activeProject = entry.article;
        projectTrigger = trigger ?? entry.folder;
        dialogContent.append(activeProject);
        dialog.setAttribute("aria-labelledby", activeProject.querySelector("h4").id);
        if (nativeDialog) dialog.showModal();
        else {
          dialog.setAttribute("open", "");
          dialogClose.focus({ preventScroll: true });
        }
        document.documentElement.classList.add("quick-project-open");
        dialog.scrollTop = 0;
      }
      if (entry.section) {
        const toolbar = dialogClose.parentElement.getBoundingClientRect();
        const section = entry.section.getBoundingClientRect();
        dialog.scrollTop += section.top - toolbar.bottom;
      }
      return;
    }
    const target = document.getElementById(hash.slice(1));
    hideProject(!target?.matches("[data-panel]"));
    if (!target) return;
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
  const linkedProject = projectEntries.get(location.hash);
  if (linkedProject) {
    document.querySelector(".quick-project-organizer").scrollIntoView({ behavior: "instant" });
    centerFolder(linkedProject.folder);
    window.addEventListener("load", restoreDialogFocus, { once: true });
  }
  const initialTarget = revealAnchor(location.hash);
  if (initialTarget?.matches("[data-panel]")) initialTarget.scrollIntoView({ behavior: "instant" });
  scheduleSectionUpdate();
  window.addEventListener("scroll", scheduleSectionUpdate, { passive: true });
  window.addEventListener("resize", scheduleSectionUpdate);
  window.addEventListener("hashchange", () => {
    syncLanguageLink();
    const target = revealAnchor(location.hash);
    if (target?.matches("[data-panel]")) target.scrollIntoView();
    if (activeProject) restoreDialogFocus();
    scheduleSectionUpdate();
  });
  document.querySelector(".quick-page").addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (projectEntries.has(link.hash)) {
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState({ quickProject: true }, "", link.hash);
      syncLanguageLink();
      revealAnchor(link.hash, link);
      return;
    }
    if (dialog.contains(link)) return;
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

  // Experience timeline: each entry with details becomes a disclosure; the latest stays open.
  for (const [position, heading] of document.querySelectorAll("[data-timeline-heading]").entries()) {
    const body = heading.parentElement.querySelector("[data-timeline-body]");
    if (!body) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "quick-timeline-toggle";
    button.setAttribute("aria-controls", body.id);
    button.append(...heading.childNodes);
    heading.append(button);
    const open = expanded => {
      button.setAttribute("aria-expanded", String(expanded));
      body.hidden = !expanded;
      heading.parentElement.toggleAttribute("data-open", expanded);
    };
    open(position === 0);
    button.addEventListener("click", () => open(body.hidden));
  }

  // Skills: a tool reveals the projects whose copy names it.
  for (const skill of document.querySelectorAll(".quick-skill")) {
    const chips = [...skill.querySelectorAll("[data-tool-panel]")];
    const buttons = chips.map(chip => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-controls", chip.dataset.toolPanel);
      button.append(...chip.childNodes);
      chip.append(button);
      return button;
    });
    for (const button of buttons) {
      button.addEventListener("click", () => {
        const pressed = button.getAttribute("aria-pressed") !== "true";
        for (const other of buttons) {
          const active = other === button && pressed;
          other.setAttribute("aria-pressed", String(active));
          document.getElementById(other.getAttribute("aria-controls")).hidden = !active;
        }
      });
    }
  }
  document.querySelector("[data-skill-hint]")?.removeAttribute("hidden");

  // Contact: copy the address, and seal the envelope when the Gmail draft opens.
  const copyButton = document.querySelector("[data-copy-email]");
  if (copyButton && navigator.clipboard) {
    const idle = copyButton.textContent;
    let reset;
    copyButton.hidden = false;
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(copyButton.dataset.copyEmail);
        copyButton.textContent = `${copyButton.dataset.copied} ✓`;
        copyButton.dataset.done = "";
        clearTimeout(reset);
        reset = setTimeout(() => { copyButton.textContent = idle; delete copyButton.dataset.done; }, 2200);
      } catch {}
    });
  }
  const envelope = document.querySelector(".quick-contact-visual");
  document.querySelector("[data-send-email]")?.addEventListener("click", () => {
    envelope.dataset.sent = "";
    setTimeout(() => delete envelope.dataset.sent, 2400);
  });

  // Header: dark while it sits over the hero, light once the hero has scrolled beneath it.
  const hero = document.getElementById("home");
  new IntersectionObserver(([entry]) => header.toggleAttribute("data-on-hero", entry.isIntersecting), {
    rootMargin: `-${Math.round(header.offsetHeight)}px 0px 0px 0px`,
  }).observe(hero);

  // Hero: the portrait's light follows a fine pointer.
  const portrait = document.querySelector(".quick-portrait");
  if (matchMedia("(pointer: fine)").matches) {
    portrait.addEventListener("pointermove", event => {
      if (reducedMotion.matches) return;
      const bounds = portrait.getBoundingClientRect();
      portrait.style.setProperty("--light-x", `${((event.clientX - bounds.left) / bounds.width) * 100}%`);
      portrait.style.setProperty("--light-y", `${((event.clientY - bounds.top) / bounds.height) * 100}%`);
      portrait.dataset.tracking = "";
    });
    portrait.addEventListener("pointerleave", () => delete portrait.dataset.tracking);
  }
  // Story excerpt: only a keyboard stop while it actually overflows (narrow screens).
  const scrollRegion = document.querySelector("[data-scroll-region]");
  if (scrollRegion) {
    const syncScrollRegion = () => {
      if (getComputedStyle(scrollRegion).overflowX !== "visible" && scrollRegion.scrollWidth > scrollRegion.clientWidth + 1) scrollRegion.tabIndex = 0;
      else scrollRegion.removeAttribute("tabindex");
    };
    syncScrollRegion();
    if (typeof ResizeObserver === "function") new ResizeObserver(syncScrollRegion).observe(scrollRegion);
    else window.addEventListener("resize", syncScrollRegion);
  }
  // Remember which mode was visited so each mode can invite the visitor to try the other one.
  function trackModes(current) {
    const key = mode => "portfolio-seen-" + mode;
    const read = mode => { try { return localStorage.getItem(key(mode)) !== null; } catch { return true; } };
    try { localStorage.setItem(key(current), "1"); } catch { /* the invitation simply stays off */ }
    for (const link of document.querySelectorAll("[data-mode-link]")) {
      if (!read(link.dataset.modeLink)) link.dataset.unseen = "";
    }
  }
  trackModes("quick");
})();

(() => {
  const opener = document.querySelector("[data-recommendation-open]");
  const dialog = document.querySelector("[data-recommendation-dialog]");
  if (!opener || !dialog) return;
  const root = document.documentElement;
  const native = typeof dialog.showModal === "function";
  (document.querySelector(".quick-page") || document.body).append(dialog);
  function open() {
    if (native) dialog.showModal(); else dialog.setAttribute("open", "");
    root.classList.add("quick-recommendation-open");
    dialog.scrollTop = 0;
  }
  function close() {
    if (native) dialog.close(); else dialog.removeAttribute("open");
    root.classList.remove("quick-recommendation-open");
    opener.focus({ preventScroll: true });
  }
  opener.addEventListener("click", open);
  dialog.querySelector("[data-recommendation-close]").addEventListener("click", close);
  dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
  });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && dialog.open) close(); });
})();

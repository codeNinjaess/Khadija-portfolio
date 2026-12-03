(() => {
  const museum = document.querySelector("[data-museum]");
  const rooms = new Map([...museum.querySelectorAll("[data-room]")].map(room => [room.dataset.room, room]));
  const map = museum.querySelector(".museum-map");
  const mapTrigger = map.querySelector("summary");
  const language = museum.querySelector("[data-language]");
  const languageTarget = language.getAttribute("href");
  const back = museum.querySelector("[data-back]");
  const main = museum.querySelector("main");
  const header = museum.querySelector(".museum-header");
  const actions = header.querySelector(".museum-header-actions");
  const actionsToggle = header.querySelector(".museum-actions-toggle");
  let active;
  let previousRoom;
  let previousWorkView;
  let previousWing;

  function parse(hash) {
    let value = hash.slice(1);
    const legacyPhase = value.match(/^(?:phase-|about\/)([1-4])$/);
    if (legacyPhase) value = "about/process/" + legacyPhase[1];
    if (value === "experience") value = "about/experience";
    const [roomSlug, ...path] = value.split("/");
    const item = path.join("/") || undefined;
    const room = rooms.get(roomSlug) || rooms.get("lobby");
    const key = room.dataset.room;
    const items = [...room.querySelectorAll("[data-detail]")];
    const selected = items.find(node => node.dataset.detail === item) || (key === "knowledge" ? items[0] : undefined);
    const sceneDetail = key === "about" && [...room.querySelectorAll("[data-scene-detail]")]
      .find(link => link.dataset.sceneDetail === item);
    const selectedItem = selected?.dataset.detail ?? (sceneDetail ? item : undefined);
    const wall = selected?.dataset.wall;
    const exhibit = selected?.hasAttribute("data-exhibit") ?? false;
    const wing = key === "about" ? selectedItem?.split("/")[0] : undefined;
    return { key, room, items, item: selectedItem, wall, exhibit, wing, explicit: item === selectedItem };
  }

  function render({ focus = false } = {}) {
    active = parse(location.hash);
    const changedRoom = previousRoom !== active.key;
    const workView = active.exhibit ? "exhibit" : active.wall ? "wall" : "room";
    const changedWorkView = active.key === "work" && previousWorkView !== workView;
    const changedWing = active.key === "about" && previousWing !== active.wing;
    const inLobby = active.key === "lobby";
    museum.dataset.active = active.key;
    actionsToggle.hidden = inLobby;
    if (changedRoom || changedWorkView) {
      const restoreToggle = !changedRoom && !inLobby && actions.contains(document.activeElement);
      setActionsExpanded(false);
      if (restoreToggle) actionsToggle.focus({ preventScroll: true });
    }
    museum.dataset.workView = workView;
    museum.dataset.workWall = active.wall || "";
    museum.dataset.experienceWing = active.wing || "";
    for (const room of rooms.values()) room.hidden = room !== active.room;
    for (const item of active.items) {
      item.hidden = item.dataset.detail !== active.item && item.dataset.detail !== active.wing &&
        !(active.exhibit && item.dataset.detail === active.wall);
    }
    back.hidden = inLobby;

    for (const link of museum.querySelectorAll("a[data-route]")) {
      const [room, ...path] = link.getAttribute("href").slice(1).split("/");
      const item = path.join("/");
      const roomLink = !item && (!link.classList.contains("project-room-link") || !active.wall) &&
        (!link.classList.contains("experience-room-link") || !active.wing);
      if (room === active.key && (roomLink || item === active.item || item === active.wing || (room === "work" && item === active.wall))) {
        link.setAttribute("aria-current", item ? "true" : "location");
      } else {
        link.removeAttribute("aria-current");
      }
    }

    language.href = languageTarget + (active.key === "lobby" ? "" : location.hash);
    if (focus && changedRoom) active.room.querySelector("h1, h2").focus({ preventScroll: true });
    if (changedRoom || changedWorkView || changedWing) window.scrollTo({ top: 0, behavior: "instant" });
    previousRoom = active.key;
    previousWorkView = workView;
    previousWing = active.wing;
    museum.dispatchEvent(new CustomEvent("museum:state", {
      detail: sceneState()
    }));
  }

  function setActionsExpanded(expanded) {
    actionsToggle.setAttribute("aria-expanded", String(expanded));
    actions.hidden = museum.dataset.active !== "lobby" && !expanded;
    if (!expanded) map.open = false;
  }

  function navigate(hash, overlay = false) {
    const current = parse(location.hash);
    const destination = parse(hash);
    const sameMapLocation = map.open && current.key === destination.key && current.item === destination.item;
    if (hash !== location.hash) history.pushState(null, "", hash);
    if (map.open) map.open = false;
    if (museum.classList.contains("has-scene")) {
      for (const list of museum.querySelectorAll(".project-list[open]")) list.open = false;
    }
    render({ focus: true });
    if (destination.wing === "experience" && destination.item !== current.item &&
        museum.classList.contains("has-scene")) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    if (destination.exhibit && destination.item !== current.item) {
      document.getElementById("focus-" + destination.item)?.focus({ preventScroll: true });
    } else if (destination.key === "work" && !destination.wall && current.wall) {
      destination.room.querySelector('.project-wall-picker [href="#work/' + current.wall + '"]')?.focus({ preventScroll: true });
    } else if (current.exhibit && destination.key === "work" && !destination.exhibit) {
      const exhibit = destination.room.querySelector('.project-overview[data-wall="' + destination.wall + '"] [href="#work/' + current.item + '"]');
      const wall = destination.room.querySelector('.project-wall-picker [aria-current="true"]');
      const list = exhibit?.closest(".project-list");
      const target = list && !list.open ? list.querySelector("summary") : exhibit || wall;
      target?.focus({ preventScroll: true });
    } else if (destination.key === "about" && current.key === "about" &&
        (overlay || current.wing !== destination.wing)) {
      const target = destination.item || "";
      const hash = "#about" + (target ? "/" + target : "");
      destination.room.querySelector('a[data-route][href="' + hash + '"]')?.focus({ preventScroll: true });
    } else if (overlay && current.key === destination.key) {
      const link = destination.room.querySelector('[aria-current="true"]');
      link?.focus({ preventScroll: true });
    } else if (sameMapLocation) {
      mapTrigger.focus({ preventScroll: true });
    }
  }

  museum.addEventListener("click", event => {
    const link = event.target.closest("a[data-route]");
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(link.getAttribute("href"));
  });
  museum.addEventListener("museum:pick", event => navigate("#" + event.detail, true));
  window.addEventListener("popstate", () => render({ focus: true }));
  window.addEventListener("hashchange", () => {
    render({ focus: true });
    if (active.room.querySelector(".room-stage")) {
      const hash = location.hash;
      requestAnimationFrame(() => {
        if (hash === location.hash) window.scrollTo({ top: 0, behavior: "instant" });
      });
    }
  });

  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    main.focus({ preventScroll: true });
  });
  actionsToggle.addEventListener("click", () => setActionsExpanded(actions.hidden));
  mapTrigger.addEventListener("keydown", event => {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    map.open = true;
    const link = map.querySelector("nav [aria-current]") || map.querySelector("nav a");
    link?.focus({ preventScroll: true });
  });
  map.addEventListener("focusout", event => {
    if (map.open && event.relatedTarget && !map.contains(event.relatedTarget)) map.open = false;
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (map.open) {
      map.open = false;
      mapTrigger.focus({ preventScroll: true });
    } else if (!actionsToggle.hidden && !actions.hidden) {
      setActionsExpanded(false);
      actionsToggle.focus({ preventScroll: true });
    } else {
      return;
    }
    event.preventDefault();
  });
  document.addEventListener("click", event => {
    if (map.open && !map.contains(event.target)) map.open = false;
    if (!actionsToggle.hidden && !actions.hidden &&
        !actions.contains(event.target) && !actionsToggle.contains(event.target)) {
      setActionsExpanded(false);
    }
  });

  museum.classList.add("museum-ready");
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => {
      museum.style.setProperty("--museum-gallery-header", header.getBoundingClientRect().height + "px");
    }).observe(header);
  }
  render();
  if (location.hash) {
    window.addEventListener("load", () => requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
    }), { once: true });
  }
  // The scene is optional. The semantic exhibit links work before it loads.
  function sceneState() {
    return { room: active.key, item: active.item, wall: active.wall, exhibit: active.exhibit, wing: active.wing, focused: active.explicit };
  }
  museum.museumState = sceneState;
})();

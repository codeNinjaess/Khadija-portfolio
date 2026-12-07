(() => {
  const museum = document.querySelector("[data-museum]");
  const rooms = new Map([...museum.querySelectorAll("[data-room]")].map(room => [room.dataset.room, room]));
  const map = museum.querySelector(".museum-map");
  const mapTrigger = map.querySelector("summary");
  const language = museum.querySelector("[data-language]");
  const languageTarget = language.getAttribute("href");
  const main = museum.querySelector("main");
  const header = museum.querySelector(".museum-header");
  const actions = header.querySelector(".museum-header-actions");
  const actionsToggle = header.querySelector(".museum-actions-toggle");
  const canvas = museum.querySelector(".museum-canvas");
  const workRoom = rooms.get("work");
  const workQuickLink = workRoom.querySelector(".museum-room-quick");
  const workQuickPage = workQuickLink.getAttribute("href").split("#")[0];
  const tourRooms = [...rooms.keys()].filter(room => room !== "lobby");
  const rtl = document.documentElement.dir === "rtl";
  const guide = museum.querySelector("[data-guide]");
  // Physical left-to-right order, shared by the Arabic and English scenes.
  const wings = {
    work: ["stands", "devices", "galleries"],
    about: ["experience", "process"],
    knowledge: ["design", "engineering", "research"]
  };
  const wingLabels = new Map([...museum.querySelectorAll(
    ".project-wall-picker a, .experience-wings a, .branch-choices a"
  )].map(link => [link.getAttribute("href"), link.textContent.trim()]));
  const gestureThreshold = 48;
  const wheelIdleTime = 350;
  let drag;
  let suppressSceneClick = false;
  let wheelX = 0;
  let wheelY = 0;
  let wheelTime = -Infinity;
  let wheelHandled = false;
  let active;
  let previousRoom;
  let previousWorkView;
  let previousWing;

  const invite = museum.querySelector("[data-museum-invite]");
  const roomsKey = "museum-rooms-visited";
  const inviteKey = "museum-complete-tour-invite-dismissed";
  const visitedRooms = new Set();
  let inviteDismissed = false;
  try {
    for (const room of JSON.parse(sessionStorage.getItem(roomsKey) || "[]")) visitedRooms.add(room);
    inviteDismissed = sessionStorage.getItem(inviteKey) !== null;
  } catch { /* Keep tracking this visit in memory. */ }
  function updateInvite(room) {
    if (room !== "lobby" && !visitedRooms.has(room)) {
      visitedRooms.add(room);
      try { sessionStorage.setItem(roomsKey, JSON.stringify([...visitedRooms])); } catch { /* in-memory state is sufficient */ }
    }
    invite.hidden = room !== "lobby" || inviteDismissed || !tourRooms.every(room => visitedRooms.has(room));
  }
  invite.querySelector("[data-invite-dismiss]").addEventListener("click", () => {
    inviteDismissed = true;
    invite.hidden = true;
    try { sessionStorage.setItem(inviteKey, "1"); } catch { /* ignored */ }
  });

  // True on a single experience board or process step (not a whole pavilion).
  const onBoard = () => active.key === "about" && Boolean(active.wing) && active.item !== active.wing;

  function updateGuide() {
    const single = active.exhibit || onBoard() || (active.key === "knowledge" && active.explicit && Boolean(active.item));
    const view = single ? "single" : active.key === "knowledge" ? "boards" :
      active.wall || active.wing ? "pavilion" : "rooms";
    guide.hidden = active.key === "lobby";
    for (const node of guide.children) node.hidden = node.dataset.guideView !== view;
  }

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
    const selected = items.find(node => node.dataset.detail === item);
    const selectedItem = selected?.dataset.detail;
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
    updateInvite(active.key);
    actionsToggle.hidden = inLobby;
    updateGuide();
    if (changedRoom || changedWorkView) {
      const restoreToggle = !changedRoom && !inLobby && actions.contains(document.activeElement);
      setActionsExpanded(false);
      if (restoreToggle) actionsToggle.focus({ preventScroll: true });
    }
    museum.dataset.workView = workView;
    museum.dataset.workWall = active.wall || "";
    workQuickLink.href = workQuickPage + "#" + (active.exhibit ? active.item : "work");
    museum.dataset.experienceWing = active.wing || "";
    for (const room of rooms.values()) room.hidden = room !== active.room;
    for (const item of active.items) {
      item.hidden = item.dataset.detail !== active.item && item.dataset.detail !== active.wing &&
        !(active.exhibit && item.dataset.detail === active.wall);
    }

    for (const link of museum.querySelectorAll("a[data-route]:not([data-room-direction])")) {
      const [room, ...path] = link.getAttribute("href").slice(1).split("/");
      const item = path.join("/");
      const roomLink = !item &&
        (!link.classList.contains("experience-room-link") || !active.wing);
      if (room === active.key && (roomLink || item === active.item || item === active.wing || (room === "work" && item === active.wall))) {
        link.setAttribute("aria-current", item ? "true" : "location");
      } else {
        link.removeAttribute("aria-current");
      }
    }

    if (!inLobby) updateRoomNavigation();
    language.href = languageTarget + (active.key === "lobby" ? "" : location.hash);
    if (focus && changedRoom) active.room.querySelector("h1, h2").focus({ preventScroll: true });
    if (changedRoom || changedWorkView || changedWing) window.scrollTo({ top: 0, behavior: "instant" });
    previousRoom = active.key;
    if (!tapHint.hidden) updateTapHint();
    previousWorkView = workView;
    previousWing = active.wing;
    museum.dispatchEvent(new CustomEvent("museum:state", {
      detail: sceneState()
    }));
  }

  function navigationTarget(direction) {
    const order = wings[active.key];
    if (!order) return;
    const current = active.wall || active.wing || (active.explicit ? active.item : undefined);
    const index = order.indexOf(current);
    if (direction === "back") {
      if (active.exhibit) return "#work/" + active.wall;
      if (onBoard()) return "#about/" + active.wing;
      return index < 0 ? "#lobby" : "#" + active.key;
    }
    const step = direction === "left" ? -1 : 1;
    if (active.exhibit) {
      const exhibits = active.items.filter(item => item.dataset.wall === active.wall && item.hasAttribute("data-exhibit"));
      const neighbor = exhibits[exhibits.findIndex(item => item.dataset.detail === active.item) + (rtl ? -step : step)];
      if (neighbor) return "#work/" + neighbor.dataset.detail;
    }
    if (onBoard()) {
      // Step board by board in the order they stand; past the last one, move on to the neighbouring pavilion.
      const boards = active.items.filter(item => item.dataset.detail.startsWith(active.wing + "/"));
      if (rtl && active.wing === "experience") boards.reverse();
      const neighbor = boards[boards.findIndex(item => item.dataset.detail === active.item) + step];
      if (neighbor) return "#about/" + neighbor.dataset.detail;
    }
    const next = index < 0
      ? order[direction === "left" ? 0 : order.length - 1]
      : order[index + step];
    return next && "#" + active.key + "/" + next;
  }

  function updateRoomNavigation() {
    const nav = active.room.querySelector("[data-room-navigation]");
    const focusedArrow = nav.contains(document.activeElement) ? document.activeElement : null;
    for (const arrow of nav.querySelectorAll("[data-room-direction]")) {
      const target = navigationTarget(arrow.dataset.roomDirection);
      arrow.hidden = !target;
      if (!target) {
        arrow.removeAttribute("href");
        continue;
      }
      const exhibit = active.exhibit ? document.getElementById("focus-" + target.split("/")[1]) : null;
      const label = arrow.dataset.roomDirection === "back" && active.exhibit
        ? nav.dataset.wallBackLabel
        : exhibit?.textContent.trim() || wingLabels.get(target) ||
          (onBoard() && museum.querySelector('a[data-route][href="' + target + '"]')?.textContent.trim()) ||
          (target === "#lobby" ? nav.dataset.lobbyLabel : nav.dataset.overviewLabel);
      arrow.href = target;
      arrow.setAttribute("aria-label", label);
      arrow.title = label;
    }
    nav.hidden = false;
    if (focusedArrow?.hidden) nav.querySelector('[data-room-direction="back"]').focus({ preventScroll: true });
  }

  function followGesture(dx, dy) {
    const direction = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : "back";
    const target = navigationTarget(direction);
    if (target) navigate(target);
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
      destination.room.querySelector('[data-room-direction="back"]').focus({ preventScroll: true });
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
  museum.addEventListener("pointerdown", event => {
    suppressSceneClick = false;
    if (!event.isPrimary) {
      drag = undefined;
      return;
    }
    if (event.button !== 0 || active.key === "lobby" || !museum.classList.contains("has-scene")) return;
    const onScreen = event.pointerType !== "mouse" && event.target.closest("[data-in-scene] .device-chassis");
    // Fingers also swipe sideways on the text and empty space around the scene, where up and down still scrolls.
    const aside = event.target !== canvas && !onScreen && event.pointerType === "touch" &&
      (event.target === main || active.room.contains(event.target)) &&
      !event.target.closest("a, button, input, video, summary, [data-in-scene]");
    if (event.target !== canvas && !aside && (!onScreen || event.target.closest("video, input"))) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, hash: location.hash, aside };
  }, true);
  window.addEventListener("pointerup", event => {
    if (drag?.id !== event.pointerId) return;
    const dx = drag.x - event.clientX;
    const dy = drag.y - event.clientY;
    const sameView = drag.hash === location.hash;
    const aside = drag.aside;
    drag = undefined;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < gestureThreshold) return;
    if (aside && Math.abs(dy) >= Math.abs(dx)) return;
    suppressSceneClick = true;
    if (sameView) followGesture(dx, dy);
  });
  window.addEventListener("pointercancel", event => {
    if (drag?.id === event.pointerId) drag = undefined;
  });
  museum.addEventListener("click", event => {
    if (!suppressSceneClick || event.detail === 0) return;
    suppressSceneClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  canvas.addEventListener("wheel", event => {
    if (active.key === "lobby" || event.ctrlKey || !museum.classList.contains("has-scene")) return;
    if (event.cancelable) event.preventDefault();
    if (event.timeStamp - wheelTime > wheelIdleTime) {
      wheelX = 0;
      wheelY = 0;
      wheelHandled = false;
    }
    wheelTime = event.timeStamp;
    // Ignore the trackpad's momentum until the next gesture.
    if (wheelHandled) return;
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
    wheelX += event.deltaX * units;
    wheelY += event.deltaY * units;
    if (Math.max(Math.abs(wheelX), Math.abs(wheelY)) < gestureThreshold) return;
    wheelHandled = true;
    followGesture(wheelX, wheelY);
  }, { passive: false });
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
    } else if (active.key !== "lobby" && navigationTarget("back")) {
      navigate(navigationTarget("back"));
    } else {
      return;
    }
    event.preventDefault();
  });
  document.addEventListener("keydown", event => {
    const direction = { ArrowLeft: "left", ArrowRight: "right" }[event.key];
    if (!direction || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (active.key === "lobby" || map.open || entryOpen() ||
        event.target.closest?.("input, textarea, select, video, [data-in-scene], .museum-header")) return;
    const target = navigationTarget(direction);
    if (!target) return;
    event.preventDefault();
    navigate(target);
  });
  document.addEventListener("click", event => {
    if (map.open && !map.contains(event.target)) map.open = false;
    if (!actionsToggle.hidden && !actions.hidden &&
        !actions.contains(event.target) && !actionsToggle.contains(event.target)) {
      setActionsExpanded(false);
    }
  });

  // First-visit helpers. The head script in the page marks `entry-open` before first paint when the start screen is due.
  const root = document.documentElement;
  const entry = document.querySelector("[data-entry]");
  const entryKey = "portfolio-entry-chosen";
  const tapHint = document.querySelector("[data-tap-hint]");
  const tapHintKey = "portfolio-tap-hint-seen";
  const phone = matchMedia("(max-width: 640px) and (pointer: coarse)");
  const entryOpen = () => root.classList.contains("entry-open");
  let tapHintDone = location.hash !== "" && location.hash !== "#lobby";
  let tapHintTimer = 0;
  try { tapHintDone ||= localStorage.getItem(tapHintKey) !== null; } catch { /* once per page without storage */ }

  function closeEntry(chosen) {
    if (!entryOpen()) return;
    root.classList.remove("entry-open");
    entry.hidden = true;
    museum.inert = false;
    if (chosen) try { localStorage.setItem(entryKey, "1"); } catch { /* the screen may return next visit */ }
    const back = entry.returnTo;
    (back && back !== document.body && document.contains(back) ? back : museum.querySelector("#lobby-title"))
      ?.focus({ preventScroll: true });
    scheduleTapHint();
  }
  function suggestQuick() {
    if (!entryOpen()) return;
    entry.querySelector(".entry-suggested").hidden = false;
    entry.querySelector("[data-entry-quick]").dataset.suggested = "";
  }
  if (entryOpen()) {
    entry.returnTo = document.activeElement;
    entry.hidden = false;
    museum.inert = true; // keeps the page behind it out of the tab order and the accessibility tree
    entry.querySelector("[data-entry-museum]").focus({ preventScroll: true });
    entry.querySelector("[data-entry-museum]").addEventListener("click", () => closeEntry(true));
    entry.querySelector("[data-entry-quick]").addEventListener("click", () => {
      try { localStorage.setItem(entryKey, "1"); } catch { /* ignored */ }
    });
    entry.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeEntry(false); // this load only: no flag, so the screen can return
      } else if (event.key === "Tab") {
        const stops = [...entry.querySelectorAll("button, a[href]")].filter(node => !node.closest("[hidden]"));
        const first = stops[0], last = stops[stops.length - 1];
        if (!entry.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
    // Point lighter devices to Quick view. Never redirect.
    if (!window.WebGL2RenderingContext || navigator.connection?.saveData || navigator.deviceMemory <= 2) suggestQuick();
    else addEventListener("load", () => { if (!museum.classList.contains("has-scene")) suggestQuick(); });
  }

  function dismissTapHint() {
    clearTimeout(tapHintTimer);
    tapHint.hidden = true;
    tapHintDone = true;
    document.removeEventListener("pointerdown", dismissTapHint, true);
    document.removeEventListener("keydown", dismissTapHint, true);
    map.removeEventListener("toggle", dismissTapHint);
  }
  // Once, on phones, in the foyer after the start screen: a soft pill that goes away on the first interaction.
  function updateTapHint() {
    if (tapHintDone || !tapHint.hidden) {
      if (!tapHint.hidden && active.key !== "lobby") dismissTapHint();
      return;
    }
    if (!phone.matches || entryOpen() || active.key !== "lobby" || !invite.hidden) return;
    // Sit in the floor strip just above the floating panel, clear of the doors, nameplates and title.
    tapHint.style.insetBlockEnd = Math.ceil(innerHeight - actions.getBoundingClientRect().top + 6) + "px";
    tapHint.hidden = false;
    const doorsBottom = Math.max(...[...museum.querySelectorAll(".door")].map(door => door.getBoundingClientRect().bottom));
    if (actions.getBoundingClientRect().top - 6 - tapHint.offsetHeight < doorsBottom + 4) { // too short a screen: skip rather than cover a door
      tapHint.hidden = true;
      return;
    }
    try { localStorage.setItem(tapHintKey, "1"); } catch { /* shown once per page without storage */ }
    tapHintTimer = setTimeout(dismissTapHint, 8000);
    document.addEventListener("pointerdown", dismissTapHint, true);
    document.addEventListener("keydown", dismissTapHint, true);
    map.addEventListener("toggle", dismissTapHint);
  }

  // The doors are placed by the scene, so wait for it to lay out (after load, or after the covered canvas regains size).
  function scheduleTapHint() {
    if (tapHintDone) return;
    const later = () => requestAnimationFrame(() => requestAnimationFrame(updateTapHint));
    if (document.readyState === "complete") later();
    else addEventListener("load", later, { once: true });
  }

  museum.classList.add("museum-ready");
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => {
      museum.style.setProperty("--museum-gallery-header", header.getBoundingClientRect().height + "px");
    }).observe(header);
  }
  render();
  scheduleTapHint();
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
  // Remember which mode was visited so each mode can invite the visitor to try the other one.
  function trackModes(current) {
    const key = mode => "portfolio-seen-" + mode;
    const read = mode => { try { return localStorage.getItem(key(mode)) !== null; } catch { return true; } };
    try { localStorage.setItem(key(current), "1"); } catch { /* the invitation simply stays off */ }
    for (const link of document.querySelectorAll("[data-mode-link]")) {
      if (!read(link.dataset.modeLink)) link.dataset.unseen = "";
    }
  }
  trackModes("museum");
  // Visitors whose device or connection may struggle with the 3D scene are pointed to the lighter Quick view.
  addEventListener("load", () => setTimeout(() => {
    const connection = navigator.connection;
    const light = !museum.classList.contains("has-scene") || connection?.saveData || navigator.deviceMemory <= 2;
    if (!light) return;
    for (const link of museum.querySelectorAll('[data-mode-link="quick"]')) link.dataset.suggest = "";
  }, 1500));
})();

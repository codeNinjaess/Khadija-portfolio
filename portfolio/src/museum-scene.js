import {
  ACESFilmicToneMapping, AdditiveBlending, Box3, BoxGeometry, BufferGeometry, CanvasTexture,
  CatmullRomCurve3, Color, CylinderGeometry, Fog, Group, HemisphereLight,
  Line, LineBasicMaterial, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OctahedronGeometry, PerspectiveCamera, Plane, PointLight, Raycaster, Scene, Sprite,
  SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { addNameplate } from "./nameplate.js";
import { applyProjectShot, createCameraPreview, projectCameraDefaults } from "./project-camera.js";
import { createProjectWalls } from "./project-walls.js";
import { addDisplayFace } from "./room-displays.js";

const museum = document.querySelector("[data-museum]");
const canvas = museum?.querySelector("canvas");
if (canvas && museum.museumState) startScene();

function startScene() {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "low-power" });
  if (!gl) return;

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, context: gl });
  } catch {
    return;
  }

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  const scene = new Scene();
  scene.background = new Color("#1b0611");
  scene.fog = new Fog("#1b0611", 16, 49);
  const camera = new PerspectiveCamera(40, 1, .12, 62);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const rtl = document.documentElement.dir === "rtl";
  const side = rtl ? -1 : 1;
  const V = (x, y, z) => new Vector3(x, y, z);
  const metal = (color, options) => new MeshStandardMaterial({ color, roughness: .42, metalness: .54, ...options });
  const emit = color => new MeshBasicMaterial({ color });
  const mat = {
    floor: metal("#42222e", { metalness: .26, roughness: .56 }),
    wall: metal("#3e192a", { metalness: .25 }),
    column: metal("#5b2439"),
    frame: metal("#91485b"),
    warm: metal("#e9a183", { metalness: .4 }),
    black: metal("#21131e", { metalness: .21 }),
    ivory: emit("#ffd6b7"),
    coral: emit("#ff8b99"),
    neon: emit("#fa326c"),
    dim: emit("#803247"),
    gold: emit("#d88f75"),
  };

  const shell = new Group();
  scene.add(shell);
  scene.add(new HemisphereLight("#ffcfbb", "#602037", 1.7));
  const ambient = point("#ff6291", 140, 38, V(1, 6, 9), scene);
  point("#ffc4a8", 140, 31, V(-5, 5, 1), scene);
  point("#ed407c", 130, 30, V(8, 4, -5), scene);

  const atmos = document.createElement("canvas");
  atmos.width = atmos.height = 128;
  const ctx = atmos.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,255,255,.56)");
  gradient.addColorStop(.19, "rgba(255,255,255,.16)");
  gradient.addColorStop(.5, "rgba(255,255,255,.055)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const glowTexture = new CanvasTexture(atmos);
  const glowMaterials = new Map();

  function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
    const object = new Mesh(geometry, material);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function group(parent, x = 0, y = 0, z = 0) {
    const object = new Group();
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function box(parent, x, y, z, w, h, d, material) {
    return mesh(new BoxGeometry(w, h, d), material, parent, x, y, z);
  }

  function point(color, intensity, distance, position, parent) {
    const light = new PointLight(color, intensity, distance, 1.8);
    light.position.copy(position);
    parent.add(light);
    return light;
  }

  function glow(parent, x, y, z, size, color, opacity) {
    const key = color + opacity;
    if (!glowMaterials.has(key)) {
      glowMaterials.set(key, new SpriteMaterial({
        map: glowTexture, color, opacity, transparent: true,
        blending: AdditiveBlending, depthWrite: false, fog: true
      }));
    }
    const sprite = new Sprite(glowMaterials.get(key));
    sprite.position.set(x, y, z);
    sprite.scale.set(size, size, 1);
    parent.add(sprite);
    return sprite;
  }

  function stroke(parent, points, color) {
    const object = new Line(new BufferGeometry().setFromPoints(points), new LineBasicMaterial({ color }));
    parent.add(object);
    return object;
  }

  function tube(parent, points, radius, material, segments = 22) {
    const path = new CatmullRomCurve3(points, false, "centripetal");
    return mesh(new TubeGeometry(path, segments, radius, 7, false), material, parent);
  }

  function circle(parent, x, y, z, radius, thickness, material) {
    return mesh(new TorusGeometry(radius, thickness, 8, 64), material, parent, x, y, z);
  }

  function pedestal(parent, x, z, radius, height = .68) {
    const p = group(parent, x, 0, z);
    mesh(new CylinderGeometry(radius * .94, radius, height, 40), mat.black, p, 0, height / 2, 0);
    mesh(new CylinderGeometry(radius * .95, radius * .95, .055, 48), mat.frame, p, 0, height - .02, 0);
    const rim = circle(p, 0, .075, 0, radius * .985, .012, mat.coral);
    rim.rotation.x = Math.PI / 2;
    return p;
  }

  box(shell, 0, -.15, -5, 35, .29, 48, mat.floor);
  box(shell, 0, 5, -10, 33, 10, .7, mat.wall);
  for (const sign of [-1, 1]) {
    box(shell, sign * 13.7, 4.7, -2, .65, 9.4, 25, mat.wall);
    for (let z = -9; z <= 10; z += 4.7) {
      box(shell, sign * 12.9, 4.65, z, .51, 9.3, .62, mat.column);
      box(shell, sign * 12.58, 4.55, z + .22, .04, 8.95, .06, mat.dim);
    }
  }
  for (let x = -15; x <= 15; x += 1.7) {
    stroke(shell, [V(x, .005, -9.8), V(x, .005, 23)], "#744151");
  }
  for (let z = -8; z < 22; z += 2.45) stroke(shell, [V(-15, .008, z), V(15, .008, z)], "#643447");
  for (let x = -12.5; x <= 13; x += 2.5) {
    box(shell, x, 4.4, -9.53, .08, 8.8, .1, mat.column);
  }
  box(shell, 0, 5.75, -9.54, 25, .035, .09, mat.dim);
  box(shell, 0, 1.12, -9.53, 25, .022, .085, mat.dim);
  glow(shell, 0, 4.8, -8.9, 23, "#c22b58", .7);

  const roots = {};
  const clicks = {};
  function stage(name) {
    roots[name] = group(scene);
    clicks[name] = [];
    return roots[name];
  }
  function hit(name, slug, object) {
    clicks[name].push({ slug, object });
    return object;
  }

  const lobby = stage("lobby");
  const lobbyCopy = museum.querySelector(".lobby-copy");
  const lobbyActions = museum.querySelector(".museum-header-actions");
  const foyerWood = metal("#4a1d34", { metalness: .18, roughness: .49 });
  const foyerMolding = metal("#71354c", { metalness: .32, roughness: .42 });
  const foyerBrass = metal("#dfac78", { metalness: .64, roughness: .31 });
  const glazing = [
    metal("#251323", { roughness: .25, metalness: .47 }),
    metal("#36202f", { roughness: .26, metalness: .42 }),
    metal("#281a30", { roughness: .25, metalness: .46 })
  ];
  const doorSpacing = 5.25;
  const doorDepth = -2.45;
  const openingHalf = 1.81;
  const openingHeight = 5.23;
  const doorTop = 6.01;
  const lobbyEyeHeight = 1.74;
  const foyerDoors = [];
  const entrances = ["work", "about", "knowledge"];
  const bevel = (parent, x, y, z, w, h, d, radius, material) =>
    mesh(new RoundedBoxGeometry(w, h, d, 2, radius), material, parent, x, y, z);

  box(lobby, 0, 7.35, doorDepth - .42, 25.8, 4.24, .8, mat.wall);
  box(lobby, 0, 6.04, doorDepth + .02, 25.8, .11, .09, foyerMolding);
  const facadeCuts = [-12.9, ...[-doorSpacing, 0, doorSpacing].flatMap(x => [x - openingHalf, x + openingHalf]), 12.9];
  for (let i = 0; i < facadeCuts.length; i += 2) {
    const left = facadeCuts[i];
    const right = facadeCuts[i + 1];
    box(lobby, (left + right) / 2, openingHeight / 2, doorDepth - .42, right - left, openingHeight, .8, mat.wall);
    box(lobby, (left + right) / 2, .18, doorDepth + .02, right - left, .24, .12, mat.column);
  }

  for (let i = 0; i < entrances.length; i++) {
    const slug = entrances[i];
    const x = (i - 1) * doorSpacing * side;
    const gate = group(lobby, x, 0, doorDepth);
    const anchor = hit("lobby", slug, group(gate, 0, 2.46, .24));
    gate.userData.entrance = { slug, object: anchor };
    const link = museum.querySelector('.lobby-doors [href="#' + slug + '"]');
    gate.userData.link = link;
    addNameplate(group(gate, 0, 5.66, .47), link.textContent.trim(), 3.57, .66, foyerBrass, museum);
    foyerDoors.push(gate);
    bevel(gate, 0, .055, -.23, 3.8, .11, 1.31, .035, mat.black);
    bevel(gate, 0, .103, .34, 3.60, .035, .14, .013, foyerBrass);
    bevel(gate, 0, openingHeight + .12, .13, 4.08, .29, .56, .065, foyerMolding);
    bevel(gate, 0, openingHeight - .005, .417, 3.77, .042, .026, .012, foyerBrass);
    box(gate, 0, 2.53, -2.64, 3.63, 5.06, .13, mat.black);
    for (const sign of [-1, 1]) {
      bevel(gate, sign * 1.93, 2.68, .12, .32, 5.36, .56, .055, foyerMolding);
      bevel(gate, sign * 1.795, 2.59, .419, .045, 5.17, .03, .011, foyerBrass);
    }
    gate.userData.leaves = [-1, 1].map(sign => {
      const leaf = group(gate, sign * 1.754, .116, -.063);
      const center = -sign * .864;
      bevel(leaf, center, 2.54, 0, 1.716, 5.08, .22, .069, foyerWood);
      bevel(leaf, center, 3.28, .118, 1.346, 2.83, .075, .038, foyerMolding);
      bevel(leaf, center, 3.28, .16, 1.19, 2.67, .065, .032, glazing[i]);
      bevel(leaf, center, .96, .126, 1.346, 1.29, .075, .043, foyerMolding);
      bevel(leaf, center, .96, .164, 1.19, 1.145, .044, .022, foyerWood);
      const handleX = -sign * 1.57;
      bevel(leaf, handleX, 1.64, .149, .13, .73, .045, .021, foyerBrass);
      for (const y of [1.34, 1.94]) bevel(leaf, handleX, y, .23, .09, .085, .155, .025, foyerBrass);
      bevel(leaf, handleX, 1.64, .31, .078, .69, .072, .034, foyerBrass);
      return { leaf, sign };
    });
  }
  point("#ffc6a2", 105, 20, V(-3, 4.9, 3.5), lobby);
  point("#ff769f", 98, 21, V(5, 4.1, 4.1), lobby);

  const exhibition = createProjectWalls(stage("work"), museum, side, { group, box, pedestal, point, glow, stroke });

  const roomDisplays = {};
  const displayBrass = metal("#b98454", { metalness: .64, roughness: .33 });
  const displayWood = metal("#552238", { metalness: .28, roughness: .45 });

  function furnish(root, source, title, titlePosition, titleWidth, fillPosition) {
    const sign = group(root, ...titlePosition);
    addNameplate(sign, title.textContent.trim(), titleWidth, .48, displayBrass, museum);
    point("#ffc6a2", 68, 14, V(...fillPosition), root);
    return { root, sign, data: JSON.parse(source.dataset.displays), frames: [...sign.children] };
  }

  function display(room, parent, index, width, height, light = false) {
    const frame = bevel(parent, 0, 0, 0, width + .12, height + .12, .15, .04, displayBrass);
    const face = addDisplayFace(parent, museum, room.data[index], width, height, .077, light);
    room.frames.push(frame);
    return face;
  }

  const experienceRoom = stage("about");
  const wingDisplays = {};
  const wingWall = metal("#3e192a", { metalness: .12, roughness: .82 });
  function furnishWing(name, x, titlePosition, titleWidth, fillPosition) {
    const root = group(experienceRoom, x, 0, -3);
    root.rotation.y = -Math.sign(x) * .24;
    const backdrop = box(root, 0, 2.65, -3.1, 10.3, 5.3, .24, wingWall);
    const trim = [.18, 4.87].map(y => box(root, 0, y, -2.96, 10.1, .04, .04, mat.frame));
    const source = document.getElementById("about/" + name);
    const title = museum.querySelector('.experience-wings [href="#about/' + name + '"]');
    const wing = furnish(root, source, title, titlePosition, titleWidth, fillPosition);
    hit("about", name, root).userData.surfaces = [backdrop, ...trim, ...wing.frames];
    wingDisplays[name] = wing;
    return wing;
  }

  const process = furnishWing("process", 6.15, [0, 2.85, -.84], 3.25, [-2.7, 4.6, 4.1]);
  const bench = process.root;
  const processPedestal = pedestal(bench, 0, -.48, 4.85, .53);
  process.frames.push(processPedestal);
  bench.userData.surfaces.push(...processPedestal.children);
  for (const x of [-1.31, 1.31]) box(bench, x, 1.66, -.92, .065, 2.19, .065, displayWood);
  for (let i = 0; i < 4; i++) {
    const holder = hit("about", "process/" + (i + 1), group(bench, (i - 1.5) * 2.28, .54, i === 1 || i === 2 ? -.64 : -.1));
    const base = box(holder, 0, .12, 0, 1.87, .24, 1.67, mat.column);
    box(holder, 0, .252, .85, 1.77, .025, .02, mat.gold);
    const board = group(holder, 0, 1.03, .04);
    box(board, 0, -.81, -.09, .11, .38, .11, displayWood);
    holder.userData.surfaces = [display(process, board, i, 1.74, 1.48, true), base];
  }

  const tree = stage("knowledge");
  const knowledgeSlot = museum.querySelector("#knowledge .room-stage");
  const knowledgeTitle = museum.querySelector('.museum-directory [href="#knowledge"] strong');
  const knowledge = furnish(tree, knowledgeSlot, knowledgeTitle, [0, .91, -.03], 3.45, [-1.7, 5.9, 4.4]);
  roomDisplays.knowledge = { ...knowledge, slot: knowledgeSlot };
  pedestal(tree, 0, -.74, 2.34, .52);
  tube(tree, [V(0, .48, -.52), V(-.45, 1.35, -.52), V(-.22, 2.15, -.65), V(.18, 2.85, -.63), V(.08, 3.68, -.62)], .13, mat.frame);
  tube(tree, [V(.26, .52, -.5), V(.1, 1.35, -.58), V(-.16, 2.13, -.62), V(.04, 2.93, -.58)], .055, mat.coral);
  const branches = [
    ["design", V(-3.22, 3.45, .01)],
    ["engineering", V(.15, 5.0, -.42)],
    ["research", V(3.1, 3.26, .13)]
  ];
  for (const [i, [key, tip]] of branches.entries()) {
    const fork = V(tip.x * .52, tip.y - .45, tip.z - .27);
    tube(tree, [V(.03, key === "engineering" ? 2.87 : 2.12, -.57), fork, tip], .071, mat.warm);
    const mount = hit("knowledge", key, group(tree, tip.x, tip.y, tip.z));
    mount.userData.surfaces = [display(knowledge, mount, i, 2.08, 1.28)];
    glow(tree, tip.x, tip.y, tip.z - .35, 3.3, "#f95180", .35);
    for (let i = 0; i < 4; i++) {
      const sign = i % 2 ? -1 : 1;
      const leaf = tip.clone().add(V(sign * (.53 + .13 * i), .42 + .21 * i, -.55 + (i - 1.5) * .16));
      const stem = tip.clone().lerp(leaf, .65);
      tube(tree, [fork, stem, leaf], .018, i % 2 ? mat.dim : mat.gold, 12);
      const ornament = mesh(new OctahedronGeometry(.105 + .025 * i), i % 2 ? mat.coral : mat.ivory, tree, leaf.x, leaf.y, leaf.z);
      knowledge.frames.push(ornament);
    }
  }
  for (let i = -2; i <= 2; i++) {
    tube(tree, [V(-.15, .82, -.48), V(i * .46, .57, -.33), V(i * .74, .54, .29)], .027, mat.gold, 13);
  }

  const experience = furnishWing("experience", -6.15, [0, 3.65, -.53], 4.3, [-2.7, 4.9, 3.8]);
  const archive = experience.root;
  const experiencePedestal = pedestal(archive, 0, -.65, 3);
  experience.frames.push(experiencePedestal);
  archive.userData.surfaces.push(...experiencePedestal.children);
  for (const x of [-1.26, 1.26]) box(archive, x, 2.08, -.62, .067, 3.03, .13, displayWood);
  const archiveCount = experience.data.length;
  for (let i = 0; i < archiveCount; i++) {
    const offset = i - (archiveCount - 1) / 2;
    const x = offset * 1.15 * side;
    const slug = "experience/" + experience.data[i].slug;
    const shelf = hit("about", slug, group(archive, x, 1.65 + (i % 3) * .31, -.3 - Math.abs(offset) * .19));
    shelf.rotation.y = offset * -.033 * side;
    shelf.userData.restZ = shelf.position.z;
    shelf.userData.restY = shelf.position.y;
    const backing = box(shelf, 0, 0, 0, .99, 2.08, .31, displayWood);
    const sheet = group(shelf, 0, 0, .15);
    shelf.userData.surfaces = [display(experience, sheet, i, .87, 1.92, true), backing];
    box(archive, x, .84, shelf.position.z, .15, 1.05, .15, mat.column);
  }
  glow(archive, 0, 2.6, -1.6, 8, "#f24c74", .34);
  // Front lights for the brass frames, the boards' backing and the podium.
  for (const x of [-2.1, 2.1]) point("#ffe3c4", 34, 9, V(x, 3.1, 1.7), archive);
  roomDisplays.about = {
    slot: museum.querySelector("#about .room-stage"),
    frames: [...experience.frames, ...process.frames]
  };

  const position = V(0, 4, 17);
  const aim = V(0, 2.8, -.4);
  const view = { position: position.clone(), aim: aim.clone(), shift: 0, center: new Vector2(), fov: camera.fov, goalFov: camera.fov };
  const projectCenter = new Vector2();
  const roomBounds = new Box3();
  const exhibitBounds = new Box3();
  const roomInverse = new Matrix4();
  const roomFrameMatrix = new Matrix4();
  const screenMatrix = new Matrix4();
  const screenCorner = new Matrix4();
  const framingCamera = camera.clone();
  const museumHeader = museum.querySelector(".museum-header");
  const projectHeading = museum.querySelector(".project-heading");
  const descriptionPlane = new Plane();
  const gapDescriptions = new Set(["luqata", "majarat-noor", "rehlati", "unibites"]);
  const devicePanelDescriptions = new Set(["luqata", "majarat-noor"]);
  const boxCorner = V();
  const floorSurface = new Group();
  floorSurface.rotation.x = -Math.PI / 2;
  floorSurface.position.y = .014;
  const exhibitPlacements = { tamassak: "right" };
  const projectResize = new ResizeObserver(() => {
    if ((!screenMount && !descriptionMount) || !sceneAvailable) return;
    adjustCamera(!projectApproach);
    resume();
  });
  let screenMount, descriptionMount, captionMount;
  // Phones and narrow windows, in either orientation. Desktop framing is left as it is.
  const compact = () => innerWidth < 800 || (innerHeight <= 500 && innerWidth > innerHeight);
  const phoneBoard = () => state.wall === "galleries" && compact();
  let sceneAvailable = true;
  let state, previousRoom, frame = 0, lastFrame = 0, previousTime = 0;
  let transition = 0;
  let projectApproach = 0;
  let currentWall, opening;
  let onScreen = true;
  let pointerX = 0;
  let fieldWidth = 0;
  let fieldHeight = 0;
  const world = V();
  const projected = V();
  const pointer = new Vector2();
  const ray = new Raycaster();
  const roomResize = new ResizeObserver(() => {
    if (!roomDisplays[state?.room] || !sceneAvailable || !fieldWidth) return;
    adjustCamera(state.room !== "about" || motion.matches);
    resume();
  });
  const cameraPreview = createCameraPreview(museum, () => {
    adjustCamera(true);
    resume();
  });

  function mountScreen(fixture) {
    if (screenMount?.fixture === fixture) return;
    if (screenMount) {
      const { viewer, chassis, screen } = screenMount;
      projectResize.unobserve(viewer);
      viewer.removeAttribute("data-in-scene");
      chassis.removeAttribute("style");
      screen.preview.visible = true;
      screenMount = undefined;
    }
    const screen = fixture?.userData.screen;
    const viewer = screen && document.getElementById("work/" + state.item)?.querySelector("[data-device]");
    if (!viewer || !sceneAvailable) return;
    const chassis = viewer.querySelector(".device-chassis");
    screenMount = { fixture, viewer, chassis, screen, corner: V(-screen.width / 2, screen.height / 2, screen.depth) };
    viewer.setAttribute("data-in-scene", "");
    projectResize.observe(viewer);
  }

  function mountDescription(fixture) {
    if (descriptionMount?.fixture === fixture) return;
    if (descriptionMount) {
      projectResize.unobserve(descriptionMount.slot);
      descriptionMount.text.style.removeProperty("transform");
      descriptionMount.text.style.removeProperty("visibility");
      descriptionMount.slot.style.removeProperty("inline-size");
      descriptionMount.exhibit.removeAttribute("data-description-placement");
      descriptionMount.exhibit.removeAttribute("data-description-gap");
      museum.style.removeProperty("--description-below-space");
      descriptionMount = undefined;
    }
    if (!fixture || !sceneAvailable) return;
    const exhibit = document.getElementById("work/" + state.item);
    const slot = exhibit?.querySelector(".project-description");
    if (!slot) return;
    descriptionMount = { fixture, exhibit, slot, text: slot.firstElementChild, corner: V() };
    projectResize.observe(slot);
  }

  function arrangeDescription() {
    const split = innerWidth >= 800 || (innerHeight <= 480 && innerWidth > innerHeight);
    let placement = exhibitPlacements[state.item] || "above";
    if (!split && (placement === "right" || placement === "left")) placement = "above";
    if (split && innerHeight < 560 && (placement === "above" || placement === "floor")) {
      placement = side === 1 ? "left" : "right";
    }
    if (devicePanelDescriptions.has(state.item) && (innerWidth < 800 || innerHeight < 560)) {
      placement = "panel";
    }
    descriptionMount.needsGap = gapDescriptions.has(state.item);
    if (phoneBoard()) {
      // Under the board when upright; sideways, on the side that has no neighbouring board.
      const empty = currentWall.fixtures.get(state.item).stand.position.x > 0 ? "right" : "left";
      placement = innerWidth > innerHeight ? empty : "below";
      descriptionMount.needsGap = false;
      descriptionMount.exhibit.removeAttribute("data-description-gap");
      museum.style.removeProperty("--description-below-space");
      descriptionMount.slot.style.removeProperty("inline-size");
    }
    descriptionMount.placement = placement;
    descriptionMount.exhibit.dataset.descriptionPlacement = placement;
  }

  function frameScreen() {
    const { fixture, viewer, screen } = screenMount;
    const slot = viewer.getBoundingClientRect();
    const stage = canvas.getBoundingClientRect();
    const top = Math.max(stage.top, slot.top);
    const bottom = Math.min(stage.bottom, slot.bottom);
    const width = Math.max(1, slot.width);
    const height = Math.max(1, bottom - top);
    const wide = fieldWidth >= 800;
    const placement = descriptionMount?.placement;
    const shortPortrait = innerHeight < 600 && innerWidth < innerHeight;
    let screenFill = .78;
    if (wide) screenFill = .66;
    else if (placement === "floor") screenFill = .725;
    else if (shortPortrait) screenFill = .745;
    const density = screenFill * Math.min(width / screen.width, height / screen.height);
    const layoutWidth = Math.max(1, Math.round(screen.width * density));
    const layoutHeight = Math.max(1, Math.round(screen.height * density));
    const distance = fieldHeight / (2 * Math.tan(Math.PI / 9) * density);
    const slotCenter = 2 * (slot.left + width / 2 - stage.left) / fieldWidth - 1;
    const pitch = placement === "floor" ? .45 : placement === "above" ? .14 : .18;
    const frameX = placement === "right" ? -.38 : placement === "left" ? .38 :
      slotCenter * (wide && placement !== "panel" ? .6 : 1);
    const frameY = placement === "floor" ? (wide ? .208 : .325) : placement === "above" ? (wide ? .475 : .425) : .41;

    aim.copy(fixture.localToWorld(V(0, 0, screen.depth)));
    position.copy(fixture.localToWorld(V(wide ? -.08 * side * distance : 0, pitch * distance, screen.depth + distance)));
    projectCenter.set(
      frameX,
      1 - 2 * (top + height * frameY - stage.top) / fieldHeight
    );
    sizeScreen(layoutWidth, layoutHeight);
    screenMount.originX = stage.left + fieldWidth / 2 - slot.left;
    screenMount.originY = stage.top + fieldHeight / 2 - slot.top;
  }

  function sizeScreen(width, height) {
    const { chassis, screen } = screenMount;
    chassis.style.width = width + "px";
    chassis.style.height = height + "px";
    screenMount.scaleX = screen.width / width;
    screenMount.scaleY = -screen.height / height;
  }

  function projectMeshBounds(mesh) {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox;
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const x of [min.x, max.x]) {
      for (const y of [min.y, max.y]) {
        for (const z of [min.z, max.z]) {
          boxCorner.set(x, y, z).applyMatrix4(mesh.matrixWorld).applyMatrix4(framingCamera.matrixWorldInverse);
          if (boxCorner.z >= -framingCamera.near) continue;
          boxCorner.applyMatrix4(framingCamera.projectionMatrix);
          const px = (boxCorner.x + 1) * fieldWidth / 2;
          const py = (1 - boxCorner.y) * fieldHeight / 2;
          left = Math.min(left, px);
          right = Math.max(right, px);
          top = Math.min(top, py);
          bottom = Math.max(bottom, py);
        }
      }
    }
    return { left, right, top, bottom };
  }

  function fitDisplay(objects, slot) {
    const stage = canvas.getBoundingClientRect();
    // Sideways phones stack the controls above a prototype board's description, so the board can use the full height.
    const beside = phoneBoard() && innerWidth > innerHeight;
    const heading = beside ? stage : projectHeading.getBoundingClientRect();
    const visibleHeight = Math.min(fieldHeight, innerHeight - museumHeader.getBoundingClientRect().height);
    const left = Math.max(0, slot ? slot.left - stage.left : 0) + 12;
    const right = Math.min(fieldWidth, slot ? slot.right - stage.left : fieldWidth) - 12;
    const top = Math.max(beside ? 0 : heading.bottom - stage.top, slot ? slot.top - stage.top : 0, 0) + 12;
    const bottom = Math.min(visibleHeight, slot ? slot.bottom - stage.top : visibleHeight) - 14;
    if (right <= left || bottom <= top) return;

    const meshes = [];
    for (const object of objects) {
      object.updateWorldMatrix(true, true);
      object.traverse(mesh => { if (mesh.isMesh) meshes.push(mesh); });
    }
    let bounds;
    for (let attempt = 0; attempt < 4; attempt++) {
      updateFramingCamera();
      bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
      for (const mesh of meshes) {
        const projected = projectMeshBounds(mesh);
        bounds.left = Math.min(bounds.left, projected.left);
        bounds.right = Math.max(bounds.right, projected.right);
        bounds.top = Math.min(bounds.top, projected.top);
        bounds.bottom = Math.max(bounds.bottom, projected.bottom);
      }
      const ratio = Math.max((bounds.right - bounds.left) / (right - left), (bounds.bottom - bounds.top) / (bottom - top));
      // Beside its description a prototype board also moves closer, until it fills its column.
      if ((ratio <= 1 && (!beside || ratio > .96)) || attempt === 3) break;
      position.x = aim.x + (position.x - aim.x) * ratio * 1.02;
      position.z = aim.z + (position.z - aim.z) * ratio * 1.02;
    }

    const offsetX = Math.max(left - bounds.left, Math.min(0, right - bounds.right));
    const offsetY = Math.max(top - bounds.top, Math.min(0, bottom - bounds.bottom));
    projectCenter.x += 2 * offsetX / fieldWidth;
    projectCenter.y -= 2 * offsetY / fieldHeight;
  }

  function fitDevice(fixture) {
    // There, the stand's nameplate hangs below the column, clear of the guide bar.
    const objects = phoneBoard() && innerWidth > innerHeight ? [fixture.object] : [fixture.object, fixture.nameplate];
    if (objects.length === 1) projectCenter.x = descriptionMount.placement === "right" ? -.59 : .59;
    fitDisplay(objects, screenMount.viewer.getBoundingClientRect());
    updateFramingCamera();
    const { corner, screen } = screenMount;
    const topLeft = fixture.object.localToWorld(corner.clone()).project(framingCamera);
    const bottomRight = fixture.object.localToWorld(V(
      corner.x + screen.width, corner.y - screen.height, corner.z
    )).project(framingCamera);
    sizeScreen(
      Math.max(1, Math.round(Math.abs(bottomRight.x - topLeft.x) * fieldWidth / 2)),
      Math.max(1, Math.round(Math.abs(bottomRight.y - topLeft.y) * fieldHeight / 2))
    );
  }

  function projectGap(fixture) {
    if (fieldWidth < 800) return null;
    const top = fieldHeight * .18;
    const bottom = fieldHeight * .68;
    const neighbors = [];
    let leftOfDevice = fieldWidth;
    let rightOfDevice = 0;
    for (const displays of exhibition.displayGroups) {
      displays.updateWorldMatrix(true, true);
      for (const stand of displays.children) {
        const selected = stand.userData.fixture?.object === fixture;
        stand.traverse(mesh => {
          if (!mesh.isMesh) return;
          const bounds = projectMeshBounds(mesh);
          if (bounds.top > bottom || bounds.bottom < top) return;
          if (selected) {
            leftOfDevice = Math.min(leftOfDevice, bounds.left);
            rightOfDevice = Math.max(rightOfDevice, bounds.right);
          } else {
            neighbors.push(bounds);
          }
        });
      }
    }
    let next = fieldWidth;
    let previous = 0;
    for (const neighbor of neighbors) {
      if (neighbor.right > rightOfDevice) next = Math.min(next, neighbor.left);
      if (neighbor.left < leftOfDevice) previous = Math.max(previous, neighbor.right);
    }
    const padding = 20;
    if (next - rightOfDevice >= 145 + 2 * padding) {
      return { left: rightOfDevice + padding, right: next - padding, top, bottom };
    }
    if (state.wall === "galleries" && leftOfDevice - previous >= 145 + 2 * padding) {
      return { left: previous + padding, right: leftOfDevice - padding, top, bottom };
    }
    return null;
  }

  function showDeviceCaption() {
    const { slot, text, exhibit } = descriptionMount;
    descriptionMount.placement = "panel";
    exhibit.dataset.descriptionPlacement = "panel";
    exhibit.removeAttribute("data-description-gap");
    museum.style.removeProperty("--description-below-space");
    slot.style.removeProperty("inline-size");
    text.style.removeProperty("transform");
    text.style.removeProperty("visibility");
    descriptionMount.scaleX = 0;
  }

  function placeDescriptionFallback(stage, shot) {
    if (screenMount && devicePanelDescriptions.has(state.item)) {
      showDeviceCaption();
      frameScreen();
      if (shot) applyProjectShot(position, aim, currentWall.wall, shot);
      fitDevice(currentWall.fixtures.get(state.item));
      return;
    }
    const { slot, text, exhibit } = descriptionMount;
    exhibit.removeAttribute("data-description-gap");
    slot.style.removeProperty("inline-size");
    const rect = slot.getBoundingClientRect();
    museum.style.setProperty("--description-below-space", Math.ceil(rect.height + 40) + "px");
    const x = stage.left + (stage.width - rect.width) / 2 - rect.left;
    const y = stage.bottom + 14 - rect.top;
    text.style.visibility = "";
    text.style.transform = "translate(" + x + "px," + y + "px)";
    descriptionMount.scaleX = 0;
  }

  function frameDescription(shot) {
    const { fixture, slot, corner, placement, needsGap, exhibit } = descriptionMount;
    if (placement === "panel") {
      showDeviceCaption();
      return;
    }
    const stage = canvas.getBoundingClientRect();
    const onFloor = placement === "floor";
    if (onFloor && floorSurface.parent !== currentWall.wall) currentWall.wall.add(floorSurface);
    const surface = onFloor ? floorSurface : fixture;
    const depth = onFloor ? 0 : (fixture.userData.screen?.depth || 0) + .36;
    const normal = V(0, 0, 1);
    const planeCenter = surface.localToWorld(V(0, 0, depth));
    normal.transformDirection(surface.matrixWorld);
    descriptionPlane.setFromNormalAndCoplanarPoint(normal, planeCenter);

    updateFramingCamera();
    const gap = needsGap ? projectGap(fixture) : null;
    if (needsGap && !gap) {
      placeDescriptionFallback(stage, shot);
      return;
    }
    if (gap) {
      exhibit.setAttribute("data-description-gap", "");
      slot.style.inlineSize = Math.floor(Math.min(310, (gap.right - gap.left) * .86)) + "px";
    }
    const rect = slot.getBoundingClientRect();
    if (gap && rect.height > gap.bottom - gap.top - 20) {
      placeDescriptionFallback(stage, shot);
      return;
    }
    museum.style.removeProperty("--description-below-space");
    const beside = placement === "right" || placement === "left";
    const descriptionX = beside ? (placement === "right" ? .48 : -.48) : onFloor ? projectCenter.x * .48 : projectCenter.x;
    let descriptionY = (rect.top + rect.height / 2 - stage.top) / fieldHeight;
    if (beside && innerWidth >= 800) descriptionY = innerHeight >= 560 ? .28 : .39;
    if (onFloor && innerWidth >= 800) descriptionY = .825;
    if (placement === "above" && innerWidth >= 800) descriptionY -= .023;
    if (gap) pointer.set((gap.left + gap.right) / fieldWidth - 1, 1 - (gap.top + gap.bottom) / fieldHeight);
    else if (phoneBoard()) pointer.set(2 * (rect.left + rect.width / 2 - stage.left) / fieldWidth - 1,
      1 - 2 * (rect.top + rect.height / 2 - stage.top) / fieldHeight);
    else pointer.set(descriptionX, 1 - 2 * descriptionY);
    ray.setFromCamera(pointer, framingCamera);
    const anchor = ray.ray.intersectPlane(descriptionPlane, V());
    descriptionMount.text.style.visibility = anchor ? "" : "hidden";
    if (!anchor) return;
    const center = anchor.clone().project(framingCamera);
    surface.worldToLocal(anchor);
    const unitsPerPixel = (dx, dy) => {
      const edge = surface.localToWorld(V(anchor.x + dx, anchor.y + dy, depth)).project(framingCamera);
      return .1 / Math.hypot((edge.x - center.x) * fieldWidth / 2, (edge.y - center.y) * fieldHeight / 2);
    };
    const scaleX = unitsPerPixel(.1, 0);
    const scaleY = unitsPerPixel(0, .1);
    corner.set(anchor.x - rect.width * scaleX / 2, anchor.y + rect.height * scaleY / 2, depth);
    if (gap) {
      for (const x of [corner.x, corner.x + rect.width * scaleX]) {
        for (const y of [corner.y, corner.y - rect.height * scaleY]) {
          boxCorner.set(x, y, depth);
          surface.localToWorld(boxCorner).project(framingCamera);
          const px = (boxCorner.x + 1) * fieldWidth / 2;
          const py = (1 - boxCorner.y) * fieldHeight / 2;
          if (px < gap.left || px > gap.right || py < gap.top || py > gap.bottom) {
            placeDescriptionFallback(stage, shot);
            return;
          }
        }
      }
    }
    descriptionMount.surface = surface;
    descriptionMount.scaleX = scaleX;
    descriptionMount.scaleY = -scaleY;
    descriptionMount.originX = stage.left + fieldWidth / 2 - rect.left;
    descriptionMount.originY = stage.top + fieldHeight / 2 - rect.top;
  }

  function projectSurface(element, { fixture, surface = fixture, corner, scaleX, scaleY, originX, originY }) {
    if (!scaleX) return;
    // Project the surface's top-left corner and its two pixel axes into CSS pixels.
    screenCorner.makeTranslation(corner.x, corner.y, corner.z);
    const e = screenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(surface.matrixWorld).multiply(screenCorner).elements;
    const x = (column, scale) => (e[column] * fieldWidth / 2 + e[column + 3] * originX) * scale;
    const y = (column, scale) => (-e[column + 1] * fieldHeight / 2 + e[column + 3] * originY) * scale;
    // Normalize the CSS transform at its origin to keep perspective consistent across engines.
    const w = e[15];
    if (w <= 0) return;
    const values = [
      x(0, scaleX) / w, y(0, scaleX) / w, 0, e[3] * scaleX / w,
      x(4, scaleY) / w, y(4, scaleY) / w, 0, e[7] * scaleY / w,
      0, 0, 1, 0,
      x(12, 1) / w, y(12, 1) / w, 0, 1
    ];
    element.style.transform = "matrix3d(" + values.map(value => value.toFixed(7)).join(",") + ")";
  }

  function setProjection(lens, center) {
    lens.updateProjectionMatrix();
    lens.projectionMatrix.elements[8] -= center.x;
    lens.projectionMatrix.elements[9] -= center.y;
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
  }

  function updateFramingCamera() {
    framingCamera.aspect = camera.aspect;
    framingCamera.fov = view.goalFov;
    framingCamera.filmOffset = view.goalShift;
    framingCamera.position.copy(position);
    framingCamera.lookAt(aim);
    setProjection(framingCamera, projectCenter);
    framingCamera.updateMatrixWorld();
  }

  function frameLobby(aspect) {
    if (!fieldWidth || !fieldHeight) return;
    const stage = canvas.getBoundingClientRect();
    const copy = lobbyCopy.getBoundingClientRect();
    const actions = lobbyActions.getBoundingClientRect();
    const top = Math.max(8, copy.bottom - stage.top + 14);
    const bottom = Math.max(top + 40, actions.top - stage.top - 14);
    const visibleHeight = bottom - top;
    lobby.scale.x = aspect < 1 ? .76 : 1;
    const horizontal = Math.max(.42, Math.min(.85, .364 * aspect));
    const vertical = horizontal / aspect;
    const distance = Math.max(9.5, 7.8 * lobby.scale.x / horizontal, doorTop * fieldHeight / (2 * vertical * visibleHeight) + .52);
    const lateral = pointerX * .13;
    position.set(lateral, lobbyEyeHeight, doorDepth + distance);
    aim.set(lateral, lobbyEyeHeight, doorDepth);
    projectCenter.y = 1 - (top + bottom) / fieldHeight - (doorTop / 2 - lobbyEyeHeight) / ((distance - .30) * vertical);
    view.goalFov = 2 * Math.atan(vertical) * 180 / Math.PI;
    view.goalShift = 0;
  }

  function placeDoorLinks() {
    for (const gate of foyerDoors) {
      let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
      for (const x of [-2.07, 2.07]) {
        for (const y of [.03, doorTop]) {
          gate.localToWorld(projected.set(x, y, .34)).project(camera);
          const px = (projected.x + 1) * fieldWidth / 2;
          const py = (1 - projected.y) * fieldHeight / 2;
          left = Math.min(left, px);
          right = Math.max(right, px);
          top = Math.min(top, py);
          bottom = Math.max(bottom, py);
        }
      }
      const { style } = gate.userData.link;
      style.setProperty("--door-left", left + "px");
      style.setProperty("--door-top", top + "px");
      style.setProperty("--door-width", right - left + "px");
      style.setProperty("--door-height", bottom - top + "px");
    }
  }

  function clearCaption() {
    captionMount?.text.style.removeProperty("transform");
    captionMount = undefined;
  }

  // Stand the board's description in the room, on the plane of the board, where the layout reserved space for it.
  function frameCaption(surface, depth) {
    const text = document.getElementById(state.room + "/" + state.item)?.querySelector(".museum-description");
    if (captionMount?.text !== text) clearCaption();
    if (!text || !sceneAvailable) return;
    text.style.removeProperty("transform");
    const rect = text.getBoundingClientRect();
    const stage = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    updateFramingCamera();
    surface.updateWorldMatrix(true, false);
    descriptionPlane.setFromNormalAndCoplanarPoint(
      V(0, 0, 1).transformDirection(surface.matrixWorld), surface.localToWorld(V(0, 0, depth)));
    const onPlane = (x, y) => {
      pointer.set(2 * (x - stage.left) / fieldWidth - 1, 1 - 2 * (y - stage.top) / fieldHeight);
      ray.setFromCamera(pointer, framingCamera);
      const found = ray.ray.intersectPlane(descriptionPlane, V());
      return found && surface.worldToLocal(found);
    };
    const corner = onPlane(rect.left, rect.top);
    const end = onPlane(rect.right, rect.bottom);
    if (!corner || !end) return;
    captionMount = {
      text, surface, corner,
      scaleX: (end.x - corner.x) / rect.width,
      scaleY: (end.y - corner.y) / rect.height,
      originX: stage.left + fieldWidth / 2 - rect.left,
      originY: stage.top + fieldHeight / 2 - rect.top
    };
  }

  // Sideways and very narrow phones: the two lower knowledge boards move apart to leave room for the description between them.
  function spreadBranches() {
    const spread = state.room === "knowledge" && state.focused && state.item === "engineering" &&
      (innerWidth < 360 || (innerWidth > innerHeight && innerHeight <= 500));
    const gap = innerWidth < innerHeight ? 1.7 : 1.15;
    for (const { slug, object } of clicks.knowledge) {
      const [, tip] = branches.find(([key]) => key === slug);
      object.position.x = tip.x + (spread && slug !== "engineering" ? gap * Math.sign(tip.x) : 0);
    }
    // On phones the room's nameplate would sit behind a board's description.
    knowledge.sign.visible = !(state.room === "knowledge" && state.focused && compact());
  }

  function frameRoomDisplay() {
    const { slot, frames } = roomDisplays[state.room];
    const wing = wingDisplays[state.wing];
    const width = slot.offsetWidth;
    const height = slot.offsetHeight;
    view.goalShift = 0;
    spreadBranches();
    if (!width || !height || !fieldHeight) return;

    const target = state.focused && state.item !== state.wing &&
      clicks[state.room].find(pick => pick.slug === state.item);
    roomBounds.makeEmpty();
    if (wing) {
      wing.root.updateWorldMatrix(true, true);
      roomInverse.copy(wing.root.matrixWorld).invert();
    } else {
      roomInverse.identity();
    }
    function includeFrame(frame) {
      frame.updateWorldMatrix(true, true);
      frame.traverse(object => {
        if (!object.geometry) return;
        if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
        roomFrameMatrix.multiplyMatrices(roomInverse, object.matrixWorld);
        roomBounds.union(exhibitBounds.copy(object.geometry.boundingBox).applyMatrix4(roomFrameMatrix));
      });
    }
    // A single board in the experience room fills the stage, so its neighbours only peek in from the sides.
    const closeUp = target && state.room === "about";
    if (target) {
      includeFrame(target.object);
      roomBounds.expandByVector(!closeUp ? V(.78, .4, .12)
        : state.wing === "experience" ? V(.06, .04, .12) : V(.1, .12, .12));
      // The raised process board still keeps its neighbours' bases above its description.
      if (state.wing === "process") roomBounds.min.y = Math.min(roomBounds.min.y, .54);
    } else {
      for (const frame of wing?.frames ?? frames) includeFrame(frame);
      if (state.room === "knowledge") roomBounds.min.y = .45;
    }

    // Use a straight-on shot and fit the display inside the space beside the controls.
    const tangent = Math.tan(Math.PI / 9);
    const horizontal = tangent * width / height;
    const center = roomBounds.getCenter(world);
    const span = roomBounds.getSize(boxCorner);
    const distance = Math.max(span.x / (2 * horizontal * .89), span.y / (2 * tangent * (closeUp ? .98 : .92)));
    position.set(center.x, center.y, Math.max(target ? 1.5 : 4.55, roomBounds.max.z + distance));
    aim.set(center.x, center.y, center.z);
    // A narrow screen backs the camera far off to fit both pavilions; keep the fog behind them.
    if (state.room === "about") {
      scene.fog.near = Math.max(21, position.z - center.z + 5);
      scene.fog.far = scene.fog.near + 28;
    }
    if (wing) {
      wing.root.localToWorld(position);
      wing.root.localToWorld(aim);
    }
    projectCenter.set(2 * (slot.offsetLeft + width / 2) / fieldWidth - 1,
      1 - 2 * (slot.offsetTop + height / 2) / fieldHeight);
    view.goalFov = 2 * Math.atan(tangent * fieldHeight / height) * 180 / Math.PI;
    if (target) frameCaption(wing?.root ?? roots.knowledge, roomBounds.max.z);
    else clearCaption();
  }

  function adjustCamera(immediate = false) {
    if (!state) return;
    projectCenter.set(0, 0);
    view.goalFov = 40;
    const aspect = fieldHeight ? fieldWidth / fieldHeight : 1.6;
    if (state.room === "work") exhibition.layout(aspect < .82);
    if (state.room === "lobby") {
      frameLobby(aspect);
    } else if (state.room === "work" && !currentWall) {
      const { distance, fov } = exhibition.frameRoom(aspect);
      position.set(pointerX * .07, 1.72, distance);
      aim.set(pointerX * .13, 2.23, -.8);
      view.goalShift = 0;
      view.goalFov = fov;
    } else if (state.room === "work" && !state.exhibit) {
      let verticalFill = .8;
      if (fieldHeight) {
        const controlsBottom = projectHeading.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top;
        const top = Math.max(fieldHeight * .1, controlsBottom + 12);
        const bottom = Math.max(fieldHeight * .1, 42);
        verticalFill = Math.max(.3, 1 - (top + bottom) / fieldHeight);
        projectCenter.y = (bottom - top) / fieldHeight;
      }
      view.goalShift = 0;
      view.goalFov = currentWall.framePavilion(aspect, verticalFill, position, aim);
    } else if (state.room === "work") {
      const narrow = aspect < .82;
      if (descriptionMount) arrangeDescription();
      const fixture = currentWall.fixtures.get(state.item);
      const closeDistance = narrow ? Math.max(5.6, 4.4 / aspect) : 5.6;
      if (screenMount && fieldWidth && fieldHeight) {
        frameScreen();
      } else {
        const target = currentWall.wall.worldToLocal(fixture.object.getWorldPosition(world));
        position.copy(currentWall.wall.localToWorld(V(target.x, target.y + .35, target.z + closeDistance)));
        aim.copy(currentWall.wall.localToWorld(target));
      }
      let shot;
      if (fieldWidth && fieldHeight) {
        const defaultShot = projectCameraDefaults[state.item];
        shot = cameraPreview?.shot(position, aim, currentWall.wall, defaultShot) ?? defaultShot;
        if (shot) applyProjectShot(position, aim, currentWall.wall, shot);
      }
      view.goalShift = 0;
      if (descriptionMount && fieldWidth && fieldHeight) {
        if ((descriptionMount.placement === "panel" || phoneBoard()) && screenMount) {
          fitDevice(fixture);
        } else if (state.wall === "galleries") {
          fitDisplay([fixture.stand]);
        }
      }
      if (state.wall !== "devices") view.goalFov = exhibition.constrainEye(position, aim, view.goalFov);
      if (descriptionMount && fieldWidth && fieldHeight) frameDescription(shot);
    } else {
      frameRoomDisplay();
    }
    if (immediate) {
      view.position.copy(position);
      view.aim.copy(aim);
      view.shift = view.goalShift;
      view.center.copy(projectCenter);
      view.fov = view.goalFov;
    }
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth < 2 || clientHeight < 2) return;
    const immediate = !projectApproach && (state?.room !== "about" || !fieldWidth || motion.matches);
    fieldWidth = clientWidth;
    fieldHeight = clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, fieldWidth < 820 ? 1.3 : 1.65));
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    adjustCamera(immediate);
    draw(performance.now(), immediate);
  }

  function draw(time, force = false) {
    const dt = Math.min(64, time - previousTime || 16);
    previousTime = time;
    const easing = force || motion.matches ? 1 : 1 - Math.exp(-dt / 145);
    view.position.lerp(position, easing);
    view.aim.lerp(aim, easing);
    view.shift += (view.goalShift - view.shift) * easing;
    view.center.lerp(projectCenter, easing);
    view.fov += (view.goalFov - view.fov) * easing;
    camera.position.copy(view.position);
    camera.filmOffset = view.shift;
    camera.fov = view.fov;
    camera.lookAt(view.aim);
    setProjection(camera, view.center);
    camera.updateMatrixWorld();
    if (state.room === "lobby" && fieldWidth && fieldHeight) placeDoorLinks();

    const t = motion.matches ? 0 : time * .001;
    ambient.intensity = 139 + 16 * Math.sin(t * .84);
    for (const { object } of clicks.lobby) {
      const gate = object.parent;
      for (const { leaf, sign } of gate.userData.leaves) {
        const angle = gate === opening ? -sign * 1.24 : 0;
        leaf.rotation.y += (angle - leaf.rotation.y) * (force || motion.matches ? 1 : .18);
      }
    }
    for (const pick of clicks.knowledge) {
      const emph = state.room === "knowledge" && state.item === pick.slug;
      pick.object.scale.setScalar(emph ? 1.06 : 1);
    }
    for (const pick of clicks.about) {
      if (!pick.slug.startsWith("process/")) continue;
      const emph = state.room === "about" && state.item === pick.slug;
      pick.object.position.y = .54 + (emph ? .15 + .045 * Math.sin(t * 1.6) : 0);
    }
    if (screenMount) {
      projectSurface(screenMount.chassis, screenMount);
      screenMount.screen.preview.visible = Boolean(projectApproach);
    }
    if (descriptionMount) projectSurface(descriptionMount.text, descriptionMount);
    if (captionMount) projectSurface(captionMount.text, captionMount);
    for (const { object } of clicks.about) {
      if (object.userData.goalY !== undefined) object.position.y += (object.userData.goalY - object.position.y) * easing;
    }
    renderer.render(scene, camera);
  }

  function loop(time) {
    frame = 0;
    if (!onScreen || document.hidden || motion.matches) return;
    if (time - lastFrame > 30) {
      draw(time);
      lastFrame = time;
    }
    frame = requestAnimationFrame(loop);
  }

  function resume() {
    if (motion.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      draw(performance.now(), true);
    } else if (!frame && onScreen && !document.hidden) {
      frame = requestAnimationFrame(loop);
    }
  }

  function present(detail) {
    const changed = detail.room !== previousRoom;
    const previousSlot = roomDisplays[previousRoom]?.slot;
    state = detail;
    opening = undefined;
    shell.visible = state.room !== "work";
    scene.fog.near = state.room === "work" ? 27 : state.room === "lobby" ? 16 : 21;
    scene.fog.far = state.room === "work" ? 75 : 49;
    if (state.room === "work") currentWall = exhibition.show(state.wall);
    const fixture = state.room === "work" && state.exhibit ? currentWall.fixtures.get(state.item)?.object : undefined;
    mountScreen(fixture);
    mountDescription(fixture);
    cameraPreview?.select(sceneAvailable && fixture ? state.item : undefined);
    for (const [name, root] of Object.entries(roots)) root.visible = state.room === name;
    for (const [name, wing] of Object.entries(wingDisplays)) {
      wing.sign.visible = !(state.room === "about" && state.focused && state.item?.startsWith(name + "/"));
    }
    if (changed) {
      if (previousSlot) roomResize.unobserve(previousSlot);
      const nextSlot = roomDisplays[state.room]?.slot;
      if (nextSlot) roomResize.observe(nextSlot);
    }
    if (changed && previousRoom && !motion.matches) {
      canvas.getAnimations().forEach(animation => animation.cancel());
      canvas.animate([{ opacity: .34 }, { opacity: 1 }], { duration: 460, easing: "ease-out" });
    }
    previousRoom = state.room;
    // The chosen experience board steps out of its row, ahead of its neighbours. Boards hanging lower
    // than it rise level with its foot, which leaves the space below clear for its description.
    const chosenBoard = state.room === "about" && state.focused &&
      clicks.about.find(({ slug, object }) => slug === state.item && object.userData.restZ !== undefined);
    for (const { slug, object } of clicks.about) {
      if (object.userData.restZ === undefined) continue;
      const chosen = chosenBoard && chosenBoard.slug === slug;
      object.position.z = object.userData.restZ + (chosen ? .75 : 0);
      object.userData.goalY = Math.max(object.userData.restY, chosenBoard ? chosenBoard.object.userData.restY : 0);
      if (chosen) object.position.y = object.userData.goalY;
    }
    if (!roomDisplays[state.room]) clearCaption();
    adjustCamera(!fieldWidth || motion.matches);
    resume();
  }

  function update(detail) {
    clearTimeout(transition);
    if (state?.room === "work" && detail.room === "work" && state.wall === detail.wall &&
        state.item !== detail.item && detail.exhibit && !motion.matches && onScreen && !document.hidden) {
      finishApproach();
      museum.setAttribute("data-project-approach", "");
      projectApproach = setTimeout(finishApproach, 460);
    } else if (detail.room !== state?.room || detail.item !== state?.item) {
      finishApproach();
    }
    const entrance = previousRoom === "lobby" && clicks.lobby.find(item => item.slug === detail.room);
    if (entrance && !motion.matches && onScreen) {
      opening = entrance.object.parent;
      const door = entrance.object.getWorldPosition(world);
      position.set(door.x * .88, lobbyEyeHeight, door.z + (view.position.z - door.z) * .56);
      aim.set(door.x, lobbyEyeHeight, door.z);
      canvas.getAnimations().forEach(animation => animation.cancel());
      canvas.animate([{ opacity: 1 }, { opacity: .34 }], { duration: 265, fill: "forwards" });
      transition = setTimeout(() => {
        transition = 0;
        present(detail);
      }, 250);
    } else {
      transition = 0;
      canvas.getAnimations().forEach(animation => animation.cancel());
      present(detail);
    }
  }

  function finishApproach() {
    clearTimeout(projectApproach);
    projectApproach = 0;
    museum.removeAttribute("data-project-approach");
  }

  function pick(event) {
    if (!state || !fieldWidth || transition) return null;
    const box = canvas.getBoundingClientRect();
    pointer.set(2 * (event.clientX - box.left) / box.width - 1, 1 - 2 * (event.clientY - box.top) / box.height);
    ray.setFromCamera(pointer, camera);
    if (state.room === "work" || state.room === "lobby") {
      if (state.room === "lobby") {
        let door = ray.intersectObjects(foyerDoors, true)[0]?.object;
        while (door && door !== lobby && !door.userData.entrance) door = door.parent;
        return door?.userData.entrance;
      }
      const hit = exhibition.pick(ray);
      if (!hit) return null;
      if (hit.wall.slug !== state.wall) return hit.wall;
      return hit.fixture?.slug === state.item ? null : hit.fixture;
    }
    let closest;
    let distance = Infinity;
    for (const item of clicks[state.room]) {
      const hit = ray.intersectObjects(item.object.userData.surfaces, false)[0];
      if (hit && hit.distance < distance) {
        closest = item;
        distance = hit.distance;
      }
    }
    if (state.room === "about" && closest) {
      const wing = closest.slug.split("/")[0];
      if (wing !== state.wing) return { slug: wing };
      if (closest.slug === state.item) return null;
    }
    return closest;
  }

  canvas.addEventListener("pointermove", event => {
    if (!transition && !motion.matches && event.pointerType === "mouse" &&
        (state?.room === "lobby" || (state?.room === "work" && !currentWall))) {
      const rect = canvas.getBoundingClientRect();
      pointerX = (event.clientX - rect.left) / rect.width * 2 - 1;
      adjustCamera();
    }
    canvas.style.cursor = pick(event) ? "pointer" : "";
  });
  canvas.addEventListener("pointerleave", () => {
    pointerX = 0;
    if (!transition) adjustCamera();
  });
  canvas.addEventListener("click", event => {
    const item = pick(event);
    if (item) museum.dispatchEvent(new CustomEvent("museum:pick", {
      detail: state.room === "lobby" ? item.slug : state.room + "/" + item.slug
    }));
  });
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    sceneAvailable = false;
    mountScreen();
    mountDescription();
    clearCaption();
    cameraPreview?.select();
    finishApproach();
    museum.classList.remove("has-scene");
    onScreen = false;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    sceneAvailable = true;
    museum.classList.add("has-scene");
    if (state.room === "work" && state.exhibit) {
      const fixture = currentWall.fixtures.get(state.item)?.object;
      mountScreen(fixture);
      mountDescription(fixture);
      if (fixture) cameraPreview?.select(state.item);
    }
    onScreen = true;
    resize();
    resume();
  });

  museum.addEventListener("museum:state", event => update(event.detail));
  museum.addEventListener("museum:surface", resume);
  new ResizeObserver(resize).observe(canvas);
  const lobbyResize = new ResizeObserver(() => {
    if (state?.room !== "lobby" || transition || !fieldHeight) return;
    adjustCamera(true);
    resume();
  });
  lobbyResize.observe(lobbyCopy);
  lobbyResize.observe(lobbyActions);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) resume();
  }).observe(canvas);
  document.addEventListener("visibilitychange", resume);
  motion.addEventListener("change", () => {
    finishApproach();
    adjustCamera(true);
    resume();
  });
  museum.classList.add("has-scene");
  update(museum.museumState());
  resize();
}

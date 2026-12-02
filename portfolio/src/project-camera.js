const radiansPerDegree = Math.PI / 180;
const cameraPreviewEnabled = false;
const landscapeDisplayShot = { distance: 94, height: 1.6, yaw: 5, tilt: 0 };

export const projectCameraDefaults = {
  tamassak: { distance: 116, height: 2.75, yaw: -3, tilt: -4 },
  luqata: { distance: 65, height: 2.3, yaw: 7, tilt: -4 },
  "majarat-noor": landscapeDisplayShot,
  rehlati: landscapeDisplayShot,
  unibites: landscapeDisplayShot
};

export function applyProjectShot(position, aim, wall, shot) {
  const target = wall.worldToLocal(aim.clone());
  const eye = wall.worldToLocal(position.clone());
  const distance = Math.hypot(eye.x - target.x, eye.z - target.z) * shot.distance / 100;
  const angle = shot.yaw * radiansPerDegree;
  eye.set(target.x + distance * Math.sin(angle), shot.height, target.z + distance * Math.cos(angle));
  position.copy(wall.localToWorld(eye));
  const pitch = Math.atan2(target.y - shot.height, distance);
  target.y = shot.height + distance * Math.tan(pitch + shot.tilt * radiansPerDegree);
  aim.copy(wall.localToWorld(target));
}

export function createCameraPreview(museum, refresh) {
  if (!cameraPreviewEnabled) return null;
  const parameter = new URLSearchParams(location.search).get("camera");
  const preview = museum.querySelector("[data-camera-preview]");
  if (!parameter || !preview) return null;

  const controls = [...preview.querySelectorAll("[data-camera-control]")].map(input => ({
    key: input.dataset.cameraControl,
    input,
    output: preview.querySelector('[data-camera-value="' + input.dataset.cameraControl + '"]'),
    min: Number(input.min),
    max: Number(input.max)
  }));
  const share = preview.querySelector("[data-camera-share]");
  const status = preview.querySelector("[data-camera-status]");
  const copy = preview.querySelector("[data-camera-copy]");
  const shots = new Map();
  const projectHash = location.hash.match(/^#work\/([a-z0-9-]+)$/);
  const shared = parameter.split(",").map(Number);
  if (projectHash && shared.length === controls.length &&
      controls.every(({ min, max }, index) => shared[index] >= min && shared[index] <= max)) {
    shots.set(projectHash[1], Object.fromEntries(controls.map(({ key }, index) => [key, shared[index]])));
  }
  let project;

  function clearShare() {
    status.textContent = "";
    share.hidden = true;
    share.value = "";
  }

  function values() {
    return Object.fromEntries(controls.map(({ key, input }) => [key, input.valueAsNumber]));
  }

  function setShot(shot) {
    if (!project) return;
    clearShare();
    shots.set(project, shot);
    refresh();
  }

  preview.addEventListener("input", event => {
    if (event.target.hasAttribute("data-camera-control")) setShot(values());
  });
  preview.querySelector("[data-eye-level]").addEventListener("click", () => {
    setShot({ ...values(), height: 1.65 });
  });
  preview.querySelector("[data-camera-reset]").addEventListener("click", () => {
    clearShare();
    shots.delete(project);
    refresh();
  });
  copy.addEventListener("click", async () => {
    if (!project) return;
    const shot = values();
    const suffix = "?camera=" + controls.map(({ key }) => shot[key]).join(",") + "#work/" + project;
    share.value = suffix;
    try {
      await navigator.clipboard.writeText(suffix);
      if (share.value === suffix && project && !preview.hidden) status.textContent = copy.dataset.copied;
    } catch {
      if (share.value !== suffix || !project || preview.hidden) return;
      share.hidden = false;
      share.select();
      status.textContent = copy.dataset.select;
    }
  });

  return {
    select(item) {
      if (item === project) return;
      project = item;
      preview.hidden = !item;
      if (!item) preview.open = false;
      clearShare();
    },

    shot(position, aim, wall, defaultShot) {
      if (!project) return;
      const shot = shots.get(project) ?? defaultShot;
      let settings = shot;
      if (!settings) {
        const target = wall.worldToLocal(aim.clone());
        const eye = wall.worldToLocal(position.clone());
        settings = {
          distance: 100,
          height: Math.round(eye.y * 20) / 20,
          yaw: Math.round(Math.atan2(eye.x - target.x, eye.z - target.z) / radiansPerDegree),
          tilt: 0
        };
      }
      for (const { key, input, output } of controls) {
        input.value = settings[key];
        const value = input.valueAsNumber;
        output.value = key === "height" ? value.toFixed(2) : value + (key === "distance" ? "%" : "°");
      }
      return shot;
    }
  };
}

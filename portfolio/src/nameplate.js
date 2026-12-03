import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { displayTypography } from "./scene-typography.js";

export function addNameplate(plate, title, width, height, material, museum) {
  plate.add(new Mesh(new RoundedBoxGeometry(width, height, .13, 3, .06), material));
  const art = document.createElement("canvas");
  art.width = 896;
  art.height = 176;
  const context = art.getContext("2d");
  const texture = new CanvasTexture(art);
  texture.colorSpace = SRGBColorSpace;
  const rtl = document.documentElement.dir === "rtl";
  const { stack, whenLoaded } = displayTypography(rtl);
  const weight = rtl ? 400 : 600;
  const font = `${weight} ${rtl ? 112 : 94}px ${stack}`;

  function engrave() {
    const gradient = context.createLinearGradient(0, 0, 0, art.height);
    gradient.addColorStop(0, "#f7d8a6");
    gradient.addColorStop(1, "#c89366");
    context.clearRect(0, 0, art.width, art.height);
    context.beginPath();
    context.roundRect(0, 0, art.width, art.height, 36);
    context.fillStyle = gradient;
    context.fill();
    context.beginPath();
    context.roundRect(11, 11, art.width - 22, art.height - 22, 27);
    context.strokeStyle = "#8d553c";
    context.lineWidth = 4;
    context.stroke();
    context.font = font;
    context.direction = rtl ? "rtl" : "ltr";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#361928";
    context.fillText(title, art.width / 2, art.height / 2, art.width - 62);
    texture.needsUpdate = true;
  }

  engrave();
  whenLoaded([weight], title, () => {
    engrave();
    museum.dispatchEvent(new Event("museum:surface"));
  });
  const face = new Mesh(new PlaneGeometry(width - .032, height - .025),
    new MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }));
  face.position.z = .068;
  plate.add(face);
}

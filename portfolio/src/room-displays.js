import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { displayTypography } from "./scene-typography.js";

export function addDisplayFace(parent, museum, display, width, height, depth, light = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = Math.round(canvas.width * height / width);
  const context = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const ar = document.documentElement.dir === "rtl";
  const { stack, whenLoaded } = displayTypography(ar);
  const titleWeight = ar ? 400 : 600;
  const image = display.image ? new Image() : null;
  const { width: w, height: h } = canvas;

  function lines(text, font) {
    context.font = font;
    const wrapped = [];
    let row = "";
    for (const word of text.split(/\s+/)) {
      const next = row ? row + " " + word : word;
      if (row && context.measureText(next).width > w - 110) {
        wrapped.push(row);
        row = word;
      } else {
        row = next;
      }
    }
    return [...wrapped, row];
  }

  function paint() {
    const background = context.createLinearGradient(0, 0, w, h);
    background.addColorStop(0, light ? "#f6e1c0" : "#4e2338");
    background.addColorStop(1, light ? "#d9b58b" : "#241322");
    context.fillStyle = background;
    context.fillRect(0, 0, w, h);
    context.strokeStyle = light ? "#9b6349" : "#be8e6c";
    context.lineWidth = 3;
    context.strokeRect(18, 18, w - 36, h - 36);
    context.strokeRect(27, 27, w - 54, h - 54);
    context.textBaseline = "middle";
    context.textAlign = "center";
    const compact = h < 550;
    const archive = h > w * 1.9;
    const titleSize = (archive ? 104 : compact ? 64 : 84) * (ar ? 1.18 : 1);
    const titleFont = `${titleWeight} ${titleSize}px ${stack}`;
    const title = lines(display.title, titleFont);
    const bodySize = (archive ? 77 : compact ? 44 : 54) * (ar ? 1.19 : 1);
    const bodyFont = `400 ${bodySize}px ${stack}`;
    const body = display.lines.map(line => lines(line, bodyFont));
    const titleStep = titleSize * (ar ? .92 : .94);
    const bodyStep = bodySize * (ar ? .98 : 1.09);
    const textHeight = title.length * titleStep + 35 +
      body.reduce((sum, rows) => sum + rows.length * bodyStep + 8, 0);
    const pictureHeight = image?.naturalWidth ? Math.min(h * .44, Math.max(0, h - textHeight - 100),
      (w - 110) * image.naturalHeight / image.naturalWidth) : 0;
    let y = (h - textHeight - pictureHeight - (pictureHeight ? 17 : 0)) / 2;

    context.font = titleFont;
    context.fillStyle = light ? "#391b29" : "#ffebd2";
    for (const row of title) {
      context.direction = /[\u0600-\u08ff]/u.test(row) ? "rtl" : "ltr";
      context.fillText(row, w / 2, y + titleStep / 2, w - 110);
      y += titleStep;
    }
    context.fillStyle = light ? "#a36548" : "#d1a179";
    context.fillRect(w * .32, y + 12, w * .36, 3);
    y += 35;
    if (pictureHeight) {
      const scale = Math.min((w - 110) / image.naturalWidth, pictureHeight / image.naturalHeight);
      const shownWidth = image.naturalWidth * scale;
      const shownHeight = image.naturalHeight * scale;
      context.drawImage(image, (w - shownWidth) / 2, y + (pictureHeight - shownHeight) / 2, shownWidth, shownHeight);
      y += pictureHeight + 17;
    }
    context.font = bodyFont;
    context.fillStyle = light ? "#542d39" : "#f4d4c6";
    for (const rows of body) {
      for (const row of rows) {
        context.direction = /[\u0600-\u08ff]/u.test(row) ? "rtl" : "ltr";
        context.fillText(row, w / 2, y + bodyStep / 2, w - 110);
        y += bodyStep;
      }
      y += 8;
    }
    texture.needsUpdate = true;
  }

  function refresh() {
    paint();
    museum.dispatchEvent(new Event("museum:surface"));
  }

  paint();
  whenLoaded(ar ? [400] : [400, titleWeight], [display.title, ...display.lines].join(" "), refresh);
  if (image) {
    image.onload = refresh;
    image.src = display.image;
  }
  const face = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map: texture, toneMapped: false }));
  face.position.z = depth;
  parent.add(face);
  return face;
}

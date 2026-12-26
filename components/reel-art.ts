import type { Entry } from "@/lib/content";

// A wide archival print. Original images stay intact in the evidence viewer.
export function printAward(
  entry: Entry,
  tint: string,
  narrow: boolean,
  image?: HTMLImageElement,
) {
  const surface = document.createElement("canvas");
  surface.width = 1440;
  surface.height = 720;
  const c = surface.getContext("2d")!;
  c.beginPath();
  c.roundRect(narrow ? 180 : 0, 0, narrow ? 1080 : 1440, 720, 104);
  c.clip();
  c.fillStyle = "#101316";
  c.fillRect(0, 0, 1440, 720);
  if (image) {
    const scale = Math.max(
      1440 / image.naturalWidth,
      720 / image.naturalHeight,
    );
    const w = image.naturalWidth * scale,
      h = image.naturalHeight * scale;
    c.drawImage(image, (1440 - w) / 2, (720 - h) * (h > w ? 0.24 : 0.4), w, h);
    const shade = c.createLinearGradient(0, 320, 0, 720);
    shade.addColorStop(0, "#08080900");
    shade.addColorStop(1, "#07080999");
    c.fillStyle = shade;
    c.fillRect(0, 320, 1440, 400);
    return surface;
  }
  const silk = c.createLinearGradient(100, 0, 1200, 720);
  ["#06070b", tint, "#08090c", "#171b21", "#030506", tint, "#090a0c"].forEach(
    (v, i) => silk.addColorStop(i / 6, v),
  );
  c.fillStyle = silk;
  c.fillRect(0, 0, 1440, 720);
  c.fillStyle = "#050710a8";
  c.fillRect(0, 0, 1440, 720);
  for (let i = 0; i < 230; i++) {
    c.beginPath();
    c.moveTo(-100, i * 5);
    c.bezierCurveTo(590, i * 1.6, 930, 1100 - i * 6, 1550, i * 5 - 340);
    c.strokeStyle =
      "rgba(255,255,255," + (0.034 + 0.03 * Math.sin(i * 0.068)) + ")";
    c.stroke();
  }
  // Machined rim, radial knurling, satin face and raised type.
  c.translate(816, 345);
  c.rotate(-0.2);
  c.scale(0.92, 1);
  const ring = (r: number, paint: CanvasGradient | string) => {
    c.fillStyle = paint;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
  };
  const metal = c.createConicGradient(-0.85, 0, 0);
  const stops =
    entry.award === "1"
      ? [
          "#6c4317",
          "#fff2ba",
          "#b07a30",
          "#ffdf8f",
          "#774515",
          "#fffadd",
          "#cc9243",
          "#6c4317",
        ]
      : [
          "#414749",
          "#fffef7",
          "#79838e",
          "#d9d7ce",
          "#414548",
          "#fbfaf2",
          "#b3bcc2",
          "#414749",
        ];
  stops.forEach((v, i) => metal.addColorStop(i / (stops.length - 1), v));
  c.shadowColor = "#000c";
  c.shadowBlur = 62;
  c.shadowOffsetY = 45;
  ring(291, "#121416");
  c.shadowColor = "transparent";
  c.shadowOffsetY = 0;
  c.shadowBlur = 0;
  for (let n = 19; n > 0; n--) {
    c.save();
    c.translate(-n, n);
    ring(290, n % 3 ? metal : "#4b4d4a");
    c.restore();
  }
  ring(291, metal);
  ring(286, "#34363b");
  ring(283, metal);
  for (let i = 0; i < 260; i++) {
    c.rotate((2 * Math.PI) / 260);
    c.fillStyle = "#10121788";
    c.fillRect(-1, 258, 1.5, i % 5 === 0 ? 20 : 12);
  }
  ring(254, "#494949");
  ring(251, metal);
  ring(243, "#161819");
  const face = c.createLinearGradient(-140, -200, 147, 192);
  ["#fffdf1", "#aeafb1", "#e6e5df", "#777f88", "#e1e1dc"].forEach((v, i) =>
    face.addColorStop(i / 4, v),
  );
  ring(241, face);
  c.globalAlpha = 0.34;
  ring(241, metal);
  c.globalAlpha = 1;
  for (let n = 225; n > 50; n -= 3) {
    c.beginPath();
    c.arc(0, 0, n, 0, 2 * Math.PI);
    c.strokeStyle = "#17171b16";
    c.stroke();
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "bold 310px Georgia,serif";
  const place = entry.award || "✦";
  for (let i = 9; i >= 0; i--) {
    c.fillStyle = i ? "#242529" : metal;
    c.fillText(place, -i, 5 + i, 315);
  }
  c.strokeStyle = "#faf6e0";
  c.lineWidth = 1.3;
  c.strokeText(place, 0, 5, 315);
  c.fillStyle = "#2e3030";
  c.font = "bold 24px monospace";
  c.fillText("✦   ✦   ✦", 0, -157);
  c.fillText((entry.awardType || "Award").toUpperCase(), 0, 171, 220);
  return surface;
}

// Project a continuous strip of a flexible sheet through a perspective camera.
// Corners and center have different depth and inertia during a change of direction.
export function projectPrint(
  c: CanvasRenderingContext2D,
  print: HTMLCanvasElement,
  width: number,
  height: number,
  offset: number,
  velocity: number,
  lean: number,
  expand: number,
  depth: boolean,
) {
  const narrow = width < 650;
  const w =
    Math.min(width * (narrow ? 0.77 : 0.59), height * 1.13) *
    (1 + expand * 0.45);
  const h = w * (narrow ? 0.67 : 0.5) * (1 + expand * 0.41);
  const pitch = h + Math.min(height * 0.165, width * 0.146);
  const center = height * 0.425 + offset * pitch + expand * height * 0.078;
  if (center + h < 0 || center - h > height) return;
  const flex = depth ? Math.tanh(velocity * 1.4) : 0;
  const angle = (depth ? lean * 0.11 : 0) + flex * 0.13;
  const columns =
    depth && Math.abs(flex) + Math.abs(lean) + expand > 0.002
      ? Math.min(380, Math.ceil(w / 2))
      : 1;
  c.globalAlpha = Math.max(0.08, 1 - Math.abs(offset) * 0.57);
  const sourceW = narrow ? print.width * 0.75 : print.width;
  const left = (print.width - sourceW) * 0.5;
  function position(u: number) {
    const curve = 1 - u * u;
    const z =
      Math.sin(angle) * u +
      Math.abs(flex) * curve * 0.14 +
      (depth ? expand * 0.21 * (1 - u) : 0);
    const perspective = 1 / (1 - 0.42 * z);
    return {
      x: width * 0.5 + w * 0.5 * u * Math.cos(angle) * perspective,
      y: center + h * (curve * flex * 0.26 + angle * u * 0.48),
      scale: perspective,
    };
  }
  let a = position(-1);
  for (let i = 0; i < columns; i++) {
    const b = position((2 * (i + 1)) / columns - 1);
    const dw = b.x - a.x;
    c.save();
    c.translate(a.x, a.y);
    c.transform(1, (b.y - a.y) / dw, 0, a.scale, 0, 0);
    c.drawImage(
      print,
      left + (sourceW * i) / columns,
      0,
      sourceW / columns,
      720,
      0,
      -h * 0.5,
      dw + (columns > 1 ? 0.65 : 0),
      h,
    );
    c.restore();
    a = b;
  }
  c.globalAlpha = 1;
}

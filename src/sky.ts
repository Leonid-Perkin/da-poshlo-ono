import type { Preferences } from "./settings/Settings";
export function landscape(canvas: HTMLCanvasElement, prefs: () => Preferences) {
  const ctx = canvas.getContext("2d", { alpha: false })!;
  let seed = 45,
    width = 0,
    height = 0,
    frame = 0,
    last = 0,
    time = 0,
    slow = 0;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scene = {
    storm: 0.35,
    sun: 0,
    boat: true,
    paused: false,
    refresh: resize,
  };
  const sky = document.createElement("canvas"),
    s = sky.getContext("2d")!;
  function resize() {
    if (!innerHeight || !innerWidth) return;
    const p = prefs(),
      scale = Math.min(
        devicePixelRatio,
        p.quality === "low" || (p.quality === "auto" && innerWidth < 700)
          ? 1
          : p.quality === "high"
            ? 2
            : 1.5,
      );
    width = innerWidth;
    height = innerHeight;
    canvas.width = sky.width = width * scale;
    canvas.height = sky.height = height * scale;
    for (const c of [s, ctx]) c.setTransform(scale, 0, 0, scale, 0, 0);
    seed = 171;
    const g = s.createLinearGradient(0, 0, 0, height);
    ["#070e26", "#132444", "#294875", "#6386a2"].forEach((a, i) =>
      g.addColorStop(i / 3, a),
    );
    s.fillStyle = g;
    s.fillRect(0, 0, width, height);
    for (let i = 0; i < 240; i++) {
      s.fillStyle = "rgba(254,245,206," + rand() * 0.65 + ")";
      const x = rand() * width,
        y = rand() * height * 0.77;
      s.fillRect(x, y, 1.4, 1.4);
      if (i % 18 === 0) {
        s.fillRect(x - 3, y, 7, 1);
        s.fillRect(x, y - 4, 1, 9);
      }
    }
    const r = Math.min(width * 0.058, height * 0.085),
      mx = width * 0.845,
      my = height * 0.205;
    const halo = s.createRadialGradient(mx, my, 0, mx, my, 4 * r);
    halo.addColorStop(0, "#ffdea860");
    halo.addColorStop(1, "#ffdaa000");
    s.fillStyle = halo;
    s.fillRect(0, 0, width, height);
    s.fillStyle = "#ffeab8";
    s.beginPath();
    s.arc(mx, my, r, 0, 7);
    s.fill();
    // Each bank has a bright upper rim and progressively denser ink below.
    for (const side of [-1, 1])
      for (let row = 0; row < 5; row++) {
        s.save();
        s.translate(side < 0 ? width : 0, 0);
        s.scale(side, 1);
        const level = height * (0.18 + row * 0.126 + (side < 0 ? 0.082 : 0));
        const bank = s.createLinearGradient(
          0,
          level - 50,
          0,
          level + height * 0.28,
        );
        bank.addColorStop(
          0,
          ["#48628a", "#354d76", "#2d4265", "#1e335a", "#15284a"][row]!,
        );
        bank.addColorStop(1, "#0c1933");
        s.fillStyle = bank;
        const span = width * (row === 0 ? 0.34 : 0.27 + row * 0.085);
        s.beginPath();
        s.moveTo(0, level);
        let x = 0,
          y = level;
        while (x < span) {
          const dx = Math.min(span - x, (0.06 + rand() * 0.13) * width),
            dy = (0.012 + rand() * 0.083) * height;
          s.bezierCurveTo(
            x + dx * 0.22,
            y - dx * 0.29,
            x + dx * 0.87,
            y - dx * 0.26,
            x + dx,
            y + dy,
          );
          x += dx;
          y += dy;
        }
        s.bezierCurveTo(
          x,
          y + height * 0.09,
          x * 0.48,
          y + height * 0.095,
          0,
          y + height * 0.04,
        );
        s.closePath();
        s.fill();
        s.restore();
      }
    // Distant ridges
    for (let j = 0; j < 3; j++) {
      s.fillStyle = ["#243858", "#192b49", "#101e38"][j]!;
      s.beginPath();
      s.moveTo(0, height);
      for (let x = 0; x <= width + 3; x += 3)
        s.lineTo(
          x,
          height *
            (0.76 +
              0.028 * j -
              0.15 * Math.abs(x / width - 0.5) +
              0.016 * Math.sin(x / 47 + j * 6.8) +
              0.008 * Math.cos(x / 22) +
              rand() * 0.006),
        );
      s.lineTo(width, height);
      s.fill();
    }
    // Printed grain
    const tile = document.createElement("canvas");
    tile.width = tile.height = 96;
    const ink = tile.getContext("2d")!,
      dots = ink.createImageData(96, 96);
    for (let i = 0; i < dots.data.length; i += 4) {
      const tone = rand() > 0.5 ? 255 : 0;
      dots.data[i] = dots.data[i + 1] = dots.data[i + 2] = tone;
      dots.data[i + 3] = rand() * 8;
    }
    ink.putImageData(dots, 0, 0);
    s.fillStyle = s.createPattern(tile, "repeat")!;
    s.fillRect(0, 0, width, height);
    draw();
  }
  function polygon(color: string, ...points: number[]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2)
      ctx.lineTo(points[i]!, points[i + 1]!);
    ctx.closePath();
    ctx.fill();
  }
  function draw() {
    const { storm, sun, boat } = scene,
      w = width,
      h = height,
      t = time;
    ctx.drawImage(sky, 0, 0, w, h);
    if (sun) {
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.8);
      g.addColorStop(0, "#89c8ee");
      g.addColorStop(1, "#ffebc5");
      ctx.globalAlpha = sun * 0.91;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fff7da";
      ctx.beginPath();
      ctx.arc(w * 0.845, h * 0.205, Math.min(w * 0.058, h * 0.085), 0, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Separate drifting banks above the painted ridges.
    for (let i = 0; i < 5; i++) {
      const drift = Math.sin(t * (0.18 + i * 0.033)) * 0.037;
      ctx.save();
      ctx.translate(
        w * ((i % 2 ? 0.94 : 0.08) + drift),
        h * (0.31 + i * 0.092),
      );
      ctx.scale(Math.min(w / 900, 1.4), h / 860);
      ctx.fillStyle = sun > 0.5 ? "#fff7e354" : "#6683ad22";
      ctx.beginPath();
      ctx.moveTo(-235, 28);
      ctx.bezierCurveTo(-210, -12, -166, -9, -124, -4);
      ctx.bezierCurveTo(-92, -68, -18, -73, 13, -21);
      ctx.bezierCurveTo(57, -48, 107, -21, 122, 6);
      ctx.quadraticCurveTo(188, -3, 233, 28);
      ctx.quadraticCurveTo(0, 48, -235, 28);
      ctx.fill();
      ctx.restore();
    }
    if (sun > 0.5) {
      const x = w * 0.845,
        y = h * 0.205;
      const light = ctx.createRadialGradient(x, y, 1, x, y, w * 0.55);
      light.addColorStop(0, "#fff8cd88");
      light.addColorStop(1, "#fff8cd00");
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, w, h);
    }
    const simple = prefs().motion !== "full";
    if (!simple && storm > 0.7 && Math.sin(t * 1.6) > 0.96) {
      ctx.globalAlpha = (Math.sin(t * 1.6) - 0.96) * 12;
      polygon(
        "#fff7dc",
        w * 0.12,
        h * 0.2,
        w * 0.07,
        h * 0.36,
        w * 0.105,
        h * 0.34,
        w * 0.06,
        h * 0.48,
        w * 0.15,
        h * 0.3,
        w * 0.115,
        h * 0.31,
      );
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = "#c1e3ff50";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    const drops =
      storm * (simple ? 55 : slow > 4 || prefs().quality === "low" ? 180 : 560);
    for (let i = 0; i < drops; i++) {
      const k = (i % 7) + 2,
        y = (i * 673 + t * (320 + k * 55)) % (h + 80),
        x = ((((i * 179 - t * 125) % (w + 120)) + w + 120) % (w + 120)) - 40;
      ctx.moveTo(x, y);
      ctx.lineTo(x - k * 0.48, y + 2 * k);
    }
    ctx.stroke();
    function wave(j: number, x: number) {
      return (
        h * (0.766 + 0.045 * j) +
        Math.sin(x * 0.014 + t + j * 7) * 9 +
        Math.cos(x * 0.023 - t + j * 3) * 4
      );
    }
    for (let j = 0; j < 6; j++) {
      if (j === 2 && boat) {
        ctx.save();
        ctx.translate(w * 0.5, wave(j, w * 0.5) + 1);
        ctx.rotate(0.052 * Math.sin(t * 1.7) - 0.055);
        const z = Math.min(w * 0.0026, h * 0.00144, 1.4);
        ctx.scale(z, z);
        const light = ctx.createRadialGradient(0, -26, 0, 0, -26, 124);
        light.addColorStop(0, "#ffba5499");
        light.addColorStop(1, "#ffc46000");
        ctx.fillStyle = light;
        ctx.fillRect(-125, -155, 250, 260);
        polygon("#db8434", -100, -48, -4, -30, 105, -46, 50, 5, -58, 6);
        polygon("#fff4ca", -56, -15, 7, -93, 64, -12);
        polygon("#ffc55e", 7, -93, 19, -9, 64, -12);
        polygon("#ffdf8a", -100, -48, 55, 3, -58, 6);
        polygon("#ffb344", -58, 6, 105, -46, 50, 5);
        polygon("#ffe4a0", -58, 6, 105, -46, -6, -2);
        ctx.restore();
      }
      ctx.fillStyle = (
        sun > 0.45
          ? ["#6faacd", "#549abe", "#3885ab", "#26779e", "#22658d", "#164f70"]
          : ["#284569", "#1a3457", "#142b4c", "#0e203c", "#0a1934", "#07142a"]
      )[j]!;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x < w + 5; x += 4) ctx.lineTo(x, wave(j, x));
      ctx.lineTo(w, h);
      ctx.fill();
      for (let i = 0; i < Math.min(60, w / 18); i++) {
        const x = (i * 137 + j * 51 + 10 * Math.sin(t + i)) % w;
        ctx.fillStyle =
          boat && j > 1 && Math.abs(x - w * 0.5) < 60
            ? "#ffcd7077"
            : "#98c9fa35";
        ctx.fillRect(x, wave(j, x) + 5 + (i % 13), 3 + (i % 21), 1.6);
      }
    }
  }
  let previous = "";
  function loop(now: number) {
    const dt = now - last;
    if (
      !scene.paused &&
      dt >=
        (prefs().quality === "low" ||
        slow > 4 ||
        (width < 700 && scene.boat && prefs().quality === "auto")
          ? 32
          : 15)
    ) {
      if (dt > 45 && dt < 200) slow++;
      else if (dt < 39) slow = Math.max(0, slow - 0.025);
      if (prefs().motion !== "minimal")
        time +=
          Math.min(dt, 60) * 0.001 * (prefs().motion === "full" ? 1 : 0.35);
      last = now;
      const key = [scene.storm, scene.sun, scene.boat, time].join("-");
      if (key !== previous) draw();
      previous = key;
    }
    frame = requestAnimationFrame(loop);
  }
  addEventListener("resize", resize);
  resize();
  loop(0);
  addEventListener("pagehide", () => cancelAnimationFrame(frame));
  addEventListener("pageshow", (e) => {
    if (e.persisted) loop(0);
  });
  return scene;
}

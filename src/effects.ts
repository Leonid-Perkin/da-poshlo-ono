import type { Renderer } from "./paper";
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const render: Renderer = (c, p, mode, t, x, y) => {
  const tau = Math.PI * 2;
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  c.save();
  if (mode === "burn") {
    c.drawImage(p, 90, 90);
    const radius = t * 970;
    c.globalCompositeOperation = "destination-out";
    dot(x, y, radius, "#000");
    c.globalCompositeOperation = "source-atop";
    const gradient = c.createRadialGradient(x, y, radius, x, y, radius + 42);
    gradient.addColorStop(0, "#ffb22b");
    gradient.addColorStop(0.24, "#572216");
    gradient.addColorStop(0.55, "#a94e12");
    gradient.addColorStop(1, "#ff850000");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 800, 600);
    c.globalCompositeOperation = "source-over";
    for (let i = 0; i < 320; i++) {
      const a = i * 2.4,
        u = x + radius * Math.cos(a),
        v = y + radius * Math.sin(a);
      if (u < 85 || u > 715 || v < 80 || v > 515) continue;
      const f = (t * 7 + i * 0.715) % 1;
      c.globalAlpha = 1 - f;
      dot(u + f * 10, v - f * 68, 14 * (1 - f), i % 2 ? "#ff8b20" : "#ffdd60");
      dot(u + f * 26, v - f * 128, 2, "#ffeeb1");
      dot(u - f * 25, v - 40 - f * 130, 6 + f * 9, "#58423566");
    }
  } else if (mode === "shredder") {
    const dy = clamp(t * 1.6) * 443;
    c.fillStyle = "#06192f";
    c.fillRect(54, 516, 692, 30);
    c.fillStyle = "#9acada";
    c.fillRect(72, 526, 656, 4);
    const left = Math.max(0, 420 - dy);
    if (left) c.drawImage(p, 0, 0, 620, left, 90, 90 + dy, 620, left);
    const offset = clamp(t * 2) * 310;
    c.clearRect(0, 0, 800, 600);
    c.translate(0, -offset);
    c.fillStyle = "#182439";
    c.fillRect(54, 502, 692, 68);
    c.fillStyle = "#708db3";
    c.fillRect(72, 511, 656, 6);
    dot(718, 540, 6, "#a6ffc9");
    if (left) c.drawImage(p, 0, 0, 620, left, 90, 90 + dy, 620, left);
    for (let i = 0; i < 31; i++) {
      const fall = clamp((t - 0.58 - (i % 6) * 0.018) * 3.1);
      c.save();
      c.translate(
        90 + i * 20 + fall * Math.sin(i) * 90,
        562 + fall * fall * 425,
      );
      c.rotate(0.06 * Math.sin(i + t * 20) + Math.cos(i) * fall);
      const h = 420 - left;
      if (h) c.drawImage(p, i * 20, left, 19, h, 0, 0, 19, h);
      c.restore();
    }
  } else if (mode === "explosion") {
    const u = clamp((t - 0.09) * 1.12);
    c.translate(Math.sin(u * 115) * (1 - u) ** 7 * 12, 0);
    c.globalAlpha = 1 - u;
    c.strokeStyle = "#ffde88";
    c.lineWidth = 15 * (1 - u);
    c.beginPath();
    c.arc(x, y, u ** 0.6 * 1000, 0, tau);
    c.stroke();
    for (let i = 0; i < 130; i++) {
      const sx = (i % 13) * 47,
        sy = Math.floor(i / 13) * 42,
        dx = sx + 113 - x,
        dy = sy + 111 - y;
      c.save();
      c.translate(
        x + dx * (1 + u * 5) + u * Math.sin(i) * 440,
        y + dy * (1 + u * 4) + u * u * 1000 - u * 430,
      );
      c.rotate(u * 12 * Math.sin(i));
      c.drawImage(p, sx, sy, 49, 42, -23, -21, 49, 42);
      c.restore();
      dot(
        x + Math.sin(i) * u * 610,
        y + Math.cos(i) * u * 610,
        i % 4 ? 4 : 24,
        i % 4 ? "#ffca53" : "#ecd6c335",
      );
    }
  } else if (mode === "rocket") {
    const fold = clamp(t * 3.4),
      flight = clamp((t - 0.36) * 1.55);
    c.globalAlpha = fold;
    for (let i = 0; i < 65; i++)
      dot(
        (i * 67) % 800,
        (i * 133 + flight * 900) % 600,
        (i % 3) + 1,
        "#fff5cd",
      );
    for (let i = 0; i < 18; i++)
      dot(i * 53, 460 + Math.cos(i) * 35 + flight * 500, 65, "#d7efff68");
    c.translate(400, 317 - flight * flight * 640);
    if (flight > 0)
      for (let i = 0; i < 34; i++)
        dot(
          Math.sin(i) * 23,
          120 + i * 7 + Math.sin(t * 90) * 9,
          34 - i * 0.9,
          i % 2 ? "#ff9732" : "#ffda78",
        );
    c.fillStyle = "#ee6c51";
    c.beginPath();
    c.moveTo(0, -32);
    c.lineTo(-108, 136);
    c.lineTo(0, 92);
    c.lineTo(108, 136);
    c.fill();
    c.fillStyle = "#fff5dc";
    c.beginPath();
    c.moveTo(0, -177);
    c.quadraticCurveTo(-98, -80, -49, 110);
    c.lineTo(49, 110);
    c.quadraticCurveTo(98, -80, 0, -177);
    c.fill();
    dot(0, -30, 42, "#e28e51");
    dot(0, -30, 34, "#192b47");
    c.globalAlpha = 1;
    c.translate(0, -30 * fold);
    c.scale(1 - 0.93 * fold, 1 - 0.93 * fold);
    c.drawImage(p, -310, -210);
  } else {
    const u = 1 - t * t;
    c.translate(x, y);
    for (let j = 0; j < 70; j++) {
      const h = j * 6,
        a = 90 + h / 2 - y;
      c.save();
      c.rotate(t * 6 + t * Math.sin(j / 20) * 2);
      c.scale(u, u);
      c.drawImage(p, 0, h, 620, 6, 90 - x, a - 3, 620, 6.6);
      c.restore();
    }
    c.rotate(t * 10);
    c.globalAlpha = 1 - clamp((t - 0.83) * 6);
    c.scale(0.04 + Math.sin(Math.PI * t), 0.04 + Math.sin(Math.PI * t));
    for (let i = 0; i < 250; i++) {
      const d = 63 + i * 0.94,
        a = i * 0.065 + t * 3;
      dot(
        Math.cos(a) * d,
        Math.sin(a) * d * 0.7,
        6 - i * 0.019,
        i % 3 ? "#ffc478" : "#c8beff",
      );
    }
    c.shadowBlur = 28;
    c.shadowColor = "#ffc275";
    dot(0, 0, 101, "#ffcb94");
    dot(0, 0, 95, "#040615");
  }
  c.restore();
};

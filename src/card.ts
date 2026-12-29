import { shapes } from "./icons";
import QRCode from "qrcode";
import { modes } from "./core/StateMachine";
export async function card(
  canvas: HTMLCanvasElement,
  mode: (typeof modes)[number],
  before: number,
  after: number,
  tall: boolean,
) {
  const h = (canvas.height = tall ? 1920 : 1080);
  canvas.width = 1080;
  const c = canvas.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#0c1732");
  g.addColorStop(1, "#365885");
  c.fillStyle = g;
  c.fillRect(0, 0, 1080, h);
  for (let i = 0; i < 160; i++) {
    c.fillStyle = "#ffedb388";
    c.fillRect((37 * i) % 1080, (i * 139) % h, 3, 3);
  }
  const line = (s: string, y: number, size: number, gold = false) => {
    c.font =
      "700 " + size + "px " + (size > 90 ? "Caveat" : '"Manrope Variable"');
    c.fillStyle = gold ? "#ffda80" : "#fff";
    c.textAlign = "center";
    c.fillText(s, 540, y, 975);
  };
  const i = modes.indexOf(mode);
  line("Да пошло оно!", h * 0.145, 144, true);
  c.save();
  c.translate(487, h * 0.2);
  c.scale(4.4, 4.4);
  c.strokeStyle = "#ffda80";
  c.lineWidth = 1.6;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke(new Path2D(shapes[mode]));
  c.restore();
  line(
    [
      "Разорвано на кусочки",
      "Сгорело дотла",
      "Всё ушло в шредер",
      "Разлетелось на части",
      "Улетело в космос",
      "Исчезло в чёрной дыре",
    ][i]!,
    h * 0.39,
    52,
  );
  line(before + "/10 → " + after + "/10", h * 0.53, 130, true);
  line("Попробуй и ты", h * 0.62, 44);
  if (location.protocol === "file:") {
    line("Сделай паузу. Выдохни.", h * 0.84, 75, true);
  } else {
    const url = new URL(import.meta.env.BASE_URL, location.origin).href;
    const qr = QRCode.create(url, { errorCorrectionLevel: "M" }).modules;
    const size = Math.floor((h * 0.24) / (qr.size + 8)),
      side = (qr.size + 8) * size;
    const left = (1080 - side) / 2,
      top = Math.round(h * 0.66);
    c.fillStyle = "#fff";
    c.fillRect(left, top, side, side);
    c.fillStyle = "#000";
    for (let r = 0; r < qr.size; r++)
      for (let col = 0; col < qr.size; col++)
        if (qr.get(r, col))
          c.fillRect(left + (col + 4) * size, top + (r + 4) * size, size, size);
    line(url, h * 0.96, 31);
  }
  return await new Promise<File>((resolve, reject) =>
    canvas.toBlob((blob) =>
      blob
        ? resolve(new File([blob], "otpustil.png", { type: "image/png" }))
        : reject(Error("PNG")),
    ),
  );
}

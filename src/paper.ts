import type { Note, modes } from "./core/StateMachine";
import { effect } from "./sound";
export type Renderer = (
  c: CanvasRenderingContext2D,
  paper: HTMLCanvasElement,
  mode: (typeof modes)[number],
  t: number,
  x: number,
  y: number,
) => void;
function sheet(note: Note, title: string) {
  const a = document.createElement("canvas");
  a.width = 620;
  a.height = 420;
  const c = a.getContext("2d")!;
  c.fillStyle = "#fffae9";
  c.fillRect(0, 0, 620, 420);
  c.fillStyle = "#b8cacf";
  for (let i = 70; i < 420; i += 31) c.fillRect(0, i, 620, 1);
  c.fillStyle = "#1c2b43";
  c.textAlign = "center";
  c.font = "700 51px Caveat";
  c.fillText(title, 310, 55);
  const body = [note.category, note.subject, note.body, note.last]
    .filter((x) => x?.trim())
    .map((x) => x!.trim().replace(/\s+/gu, " "))
    .join("  ·  ");
  const letters = Array.from(
    new Intl.Segmenter("ru").segment(body),
    (a) => a.segment,
  );
  const size = Math.max(
    9,
    Math.min(38, Math.floor(Math.sqrt(139000 / letters.length))),
  );
  c.font = "700 " + size + "px Caveat";
  let line = "",
    length = 0;
  const lines: string[] = [];
  for (const l of letters) {
    const w = c.measureText(l).width;
    if (length + w > 558) {
      lines.push(line);
      length = 0;
      line = "";
    }
    line += l;
    length += w;
  }
  lines.push(line);
  const step = Math.min(size * 1.25, 310 / lines.length);
  c.translate(310, 78);
  c.scale(1, Math.min(1, step / size));
  lines.forEach((text, i) =>
    c.fillText(text, 0, (i + 1) * Math.max(step, size), 560),
  );
  return a;
}
export function paperScene(
  view: HTMLCanvasElement,
  note: Note,
  title: string,
  mode: (typeof modes)[number],
  paused: () => boolean,
  minimal: boolean,
  done: () => void,
  render?: Renderer,
) {
  view.width = 800;
  view.height = 600;
  const c = view.getContext("2d")!;
  let paper = sheet(note, title);
  const cuts: Path2D[] = [];
  let frame = 0,
    last = 0,
    elapsed = 0,
    x = 400,
    y = 335,
    running = false,
    dead = false,
    drag = false;
  let points: number[][] = [];
  let pointer = -1;
  function cut() {
    const path = new Path2D();
    const pts =
      points.length > 4
        ? points
        : Array.from({ length: 26 }, (_, i) => [
            390 + Math.sin(i * 0.65) * 23,
            i * 24,
          ]);
    const start = pts[0]!,
      end = pts.at(-1)!;
    const vertical =
      Math.abs(end[1]! - start[1]!) >= Math.abs(end[0]! - start[0]!);
    if (vertical ? start[1]! > end[1]! : start[0]! > end[0]!) pts.reverse();
    path.moveTo(0, 0);
    path.lineTo(vertical ? pts[0]![0]! : 0, vertical ? 0 : pts[0]![1]!);
    for (const [a, b] of pts)
      path.lineTo(a! + Math.random() * 12 - 6, b! + Math.random() * 12 - 6);
    if (vertical) {
      path.lineTo(pts.at(-1)![0]!, 600);
      path.lineTo(0, 600);
    } else {
      path.lineTo(800, pts.at(-1)![1]!);
      path.lineTo(800, 0);
    }
    path.closePath();
    cuts.push(path);
    points = [];
  }
  function pieces(t: number) {
    const n = 1 << cuts.length;
    for (let i = 0; i < n; i++) {
      c.save();
      const direction = i & 1 ? -1 : 1,
        fall = Math.max(0, (t - 0.4) / 0.6);
      const dx =
        direction * (Math.min(t * 15, 1) * 18 + fall * 320) +
        Math.sin(i * 12) * fall * 180;
      c.translate(
        400 + dx + fall * fall * 260,
        300 +
          fall * fall * 800 -
          fall * (100 + i * 45) +
          (i - 1) * Math.min(t * 15, 1) * 9,
      );
      c.rotate(
        direction * (Math.min(t * 15, 1) * 0.065 + fall * (0.9 + i * 0.1)),
      );
      c.translate(-400, -300);
      cuts.forEach((path, j) => {
        if (i & (1 << j)) c.clip(path);
        else {
          const inverse = new Path2D(path);
          inverse.rect(-100, -100, 1000, 800);
          c.clip(inverse, "evenodd");
        }
      });
      c.drawImage(paper, 90, 90);
      c.restore();
    }
  }
  function tick(now: number) {
    if (dead) return;
    if (!paused()) {
      elapsed += Math.min(50, now - last);
      last = now;
      const t = Math.min(
        1,
        elapsed / (minimal ? 400 : mode === "tear" ? 3450 : 3100),
      );
      c.clearRect(0, 0, 800, 600);
      try {
        if (minimal) {
          c.globalAlpha = 1 - t;
          c.drawImage(paper, 90, 90);
        } else if (mode === "tear") pieces(t);
        else if (render) render(c, paper, mode, t, x, y);
      } catch {
        done();
        return;
      }
      if (t >= 1) {
        done();
        return;
      }
    } else last = now;
    frame = requestAnimationFrame(tick);
  }
  function play() {
    if (dead || paused()) return;
    if (mode === "tear" && cuts.length < 3) {
      cut();
      effect("tear");
    }
    if (running) return;
    running = true;
    if (mode === "rocket") view.dispatchEvent(new Event("launch"));
    last = performance.now();
    if (mode !== "tear") effect(mode);
    frame = requestAnimationFrame(tick);
  }
  function locate(e: PointerEvent) {
    const box = view.getBoundingClientRect();
    x = ((e.clientX - box.left) * 800) / box.width;
    y = ((e.clientY - box.top) * 600) / box.height;
  }
  function idle() {
    c.clearRect(0, 0, 800, 600);
    c.drawImage(paper, 90, 90);
    if (mode === "shredder") {
      c.fillStyle = "#071422";
      c.fillRect(54, 516, 692, 30);
      c.fillStyle = "#9acada";
      c.fillRect(72, 526, 656, 4);
    }
  }
  idle();
  view.onpointerdown = (e) => {
    if (
      drag ||
      paused() ||
      (running && (mode !== "tear" || cuts.length >= 3 || elapsed > 1400))
    )
      return;
    pointer = e.pointerId;
    view.setPointerCapture(e.pointerId);
    drag = true;
    locate(e);
    points = [[x, y]];
  };
  view.onpointermove = (e) => {
    if (!drag || e.pointerId !== pointer) return;
    locate(e);
    if (mode === "tear" && points.length < 2048) points.push([x, y]);
    if (!running && mode === "tear") {
      c.fillStyle = "#827867";
      c.fillRect(x - 2, y - 2, 5, 5);
    }
    if (!running && mode === "shredder") {
      idle();
      c.clearRect(90, 90, 620, 420);
      c.drawImage(
        paper,
        90,
        90 + Math.max(0, Math.min(180, y - points[0]![1]!)),
      );
    }
  };
  view.onpointerup = (e) => {
    if (drag && e.pointerId === pointer) {
      drag = false;
      locate(e);
      play();
    }
  };
  view.onpointercancel = (e) => {
    if (e.pointerId !== pointer) return;
    points = [];
    drag = false;
    if (!running) idle();
  };
  return {
    play,
    configure(label: string, simplify: boolean) {
      minimal = simplify;
      if (label !== title) {
        title = label;
        paper.width = 0;
        paper = sheet(note, title);
        if (!running) idle();
      }
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(frame);
      view.onpointerdown =
        view.onpointermove =
        view.onpointerup =
        view.onpointercancel =
          null;
      view.width = paper.width = 0;
      points = [];
      cuts.length = 0;
    },
  };
}

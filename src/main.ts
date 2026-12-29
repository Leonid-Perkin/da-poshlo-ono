import { registerOffline } from "./offline";
import { shapes } from "./icons";
import { feedback } from "./text";
import { audio, effect, microphone } from "./sound";
import "./styles.css";
import { landscape } from "./sky";
import { StateMachine, modes, type Note } from "./core/StateMachine";
import { SceneManager, type Resources } from "./core/SceneManager";
import { Settings } from "./settings/Settings";
import { categories, language, levels, names } from "./text";
const machine = new StateMachine(),
  manager = new SceneManager();
const settings = new Settings(
  () => localStorage,
  matchMedia("(prefers-reduced-motion: reduce)").matches,
);
const root = document.documentElement,
  main = document.querySelector("main")!,
  sky = landscape(document.querySelector("#sky")!, () => settings.value);
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  parent: HTMLElement,
  cls = "",
  txt = "",
) {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = txt;
  parent.append(e);
  return e;
}
function button(parent: HTMLElement, label: string, fn: () => void, cls = "") {
  const b = el("button", parent, cls, label);
  b.onclick = fn;
  return b;
}
function icon(p: HTMLElement, k: keyof typeof shapes) {
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg"),
    path = document.createElementNS(ns, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", shapes[k]);
  svg.append(path);
  p.append(svg);
}
function tool(
  p: HTMLElement,
  label: string,
  k: keyof typeof shapes,
  fn: () => void,
) {
  const b = button(p, "", fn, "round");
  b.title = label;
  b.setAttribute("aria-label", label);
  icon(b, k);
  return b;
}
const header = el("header", document.body),
  footer = el("footer", document.body),
  dialog = el("dialog", document.body);
let stopMic = () => {};
let listening = false;
let paused = false,
  refreshText = () => {},
  mode: (typeof modes)[number] = "tear";
const words = () => language(settings.value.softLanguage);
function sync() {
  paused = document.hidden || dialog.open;
  sky.paused = paused;
  audio(settings.value, paused || listening, sky.sun > 0);
  manager.setPaused(paused);
  if (paused) stopMic();
}
function modal(title: string) {
  dialog.replaceChildren();
  const bar = el("div", dialog, "row");
  el("h2", bar, "", title);
  dialog.setAttribute("aria-label", title);
  tool(bar, "Закрыть", "close", () => dialog.close());
  dialog.showModal();
  sync();
}
let focusTarget = "";
dialog.addEventListener("beforetoggle", () => {
  if (!dialog.open)
    focusTarget = document.activeElement?.getAttribute("aria-label") ?? "";
});
dialog.onclose = () => {
  if (focusTarget === "Настройки")
    header
      .querySelector<HTMLButtonElement>('button[aria-label="Настройки"]')
      ?.focus();
  dialog.replaceChildren();
  sync();
};
const home = () => {
  stopMic();
  if (
    (machine.note ||
      Array.from(main.querySelectorAll("textarea")).some((f) =>
        f.value.trim(),
      ) ||
      main.querySelector(".chips [aria-pressed=true]")) &&
    !confirm("Удалить записку и начать заново?")
  )
    return;
  go({ type: "reset", confirmed: true });
};
function controls() {
  audio(settings.value, paused || listening, sky.sun > 0);
  root.dataset.motion = settings.value.motion;
  header.replaceChildren();
  footer.replaceChildren();
  const logo = el("div", header, "logo");
  icon(logo, "ship");
  logo.append("Да пошло оно!");
  const actions = el("span", header);
  const sound = settings.value.sound;
  tool(
    actions,
    sound ? "Выключить звук" : "Включить звук",
    sound ? "sound" : "mute",
    () => {
      settings.update({ sound: !sound });
      controls();
      header.querySelector("button")?.focus();
    },
  );
  tool(actions, "Настройки", "gear", options);
  if (machine.state !== "welcome") tool(actions, "Завершить", "close", home);
  footer.hidden = machine.state !== "welcome";
  const privacy = button(
    footer,
    "",
    () => {
      modal("Что остаётся в браузере");
      el(
        "p",
        dialog,
        "",
        "Текст записки и оценки остаются в памяти вкладки. Записка удаляется после уничтожения или сброса. Микрофон измеряет громкость без записи. Сохраняются только настройки и файлы приложения.",
      );
      el(
        "p",
        dialog,
        "",
        "GitHub Pages может обрабатывать технические данные запросов. В карточку попадают только способ, оценки и адрес сайта. Это развлечение, а не медицинская помощь.",
      );
    },
    "ghost",
  );
  icon(privacy, "lock");
  privacy.append("Конфиденциальность");
  const soft = button(
    footer,
    settings.value.softLanguage ? "Без мата ✓" : "Без мата",
    () => {
      settings.update({ softLanguage: !settings.value.softLanguage });
      controls();
      footer.querySelector<HTMLButtonElement>("[aria-pressed]")?.focus();
    },
    "ghost",
  );
  soft.setAttribute("aria-pressed", String(settings.value.softLanguage));
  refreshText();
}
function options() {
  modal("Настройки");
  for (const [key, name] of [
    ["sound", "Звук"],
    ["volume", "Громкость"],
    ["softLanguage", "Без мата"],
    ["quality", "Графика"],
    ["motion", "Анимации"],
    ["vibrate", "Вибрация"],
  ] as const) {
    if (key === "vibrate" && !navigator.vibrate) continue;
    const label = el("label", dialog, "row", name);
    if (key === "motion" || key === "quality") {
      const select = el("select", label);
      for (const [val, txt] of Object.entries(
        key === "quality"
          ? { auto: "Авто", low: "Низкая", medium: "Средняя", high: "Высокая" }
          : { full: "Полные", reduced: "Упрощённые", minimal: "Минимальные" },
      ))
        select.add(new Option(txt, val));
      select.value = settings.value[key];
      select.onchange = () => {
        settings.update({ [key]: select.value });
        controls();
        sky.refresh();
      };
    } else {
      const input = el("input", label);
      if (key === "volume") {
        input.type = "range";
        input.value = String(settings.value.volume);
      } else {
        input.type = "checkbox";
        input.checked = settings.value[key];
      }
      input.oninput = () => {
        settings.update({
          [key]: key === "volume" ? input.valueAsNumber : input.checked,
        });
        controls();
      };
    }
  }
  button(dialog, "Сбросить настройки", () => {
    settings.reset();
    controls();
    sky.refresh();
    dialog.close();
  });
}
function go(
  action: Parameters<StateMachine["dispatch"]>[0],
  version = machine.version,
) {
  if (machine.dispatch(action, version)) show();
}
function show() {
  manager.show({
    enter(r: Resources) {
      const state = machine.state,
        id = machine.version;
      root.dataset.scene = state;
      main.replaceChildren();
      controls();
      const page = el("section", main),
        title = (t: string) => el("h1", page, "", t);
      const next = () => go({ type: "done" }, id);
      const skip = () => go({ type: "skip" }, id);
      const actions = () => el("div", page, "actions");
      sky.boat = state === "welcome";
      sky.sun = ["after", "result", "breathe"].includes(state) ? 1 : 0;
      sky.storm = sky.sun ? 0 : state === "welcome" ? 0.34 : 0.53;
      if (state === "welcome") {
        page.className = "hero";
        const h = title("Да пошло ");
        el("em", h, "", "оно!");
        const sub = el("p", page);
        const b = button(page, "", () => go({ type: "start" }, id), "primary");
        refreshText = () => {
          sub.textContent = words().tag;
          b.textContent = words().start;
          icon(b, "arrow");
        };
      }
      if (state === "note") {
        let category = "";
        const tags = el("div", page, "chips");
        const paper = el("div", page, "paper"),
          heading = el("h1", paper);
        const note: Note = {};
        const error = el("div", page, "error");
        error.id = "note-limit";
        error.setAttribute("role", "alert");
        const submit = button(
          page,
          "Дальше",
          () => {
            if (
              !machine.dispatch(
                { type: "submit", note: { ...note, category } },
                id,
              )
            )
              error.textContent =
                "Выбери тему или заполни одно из первых двух полей в пределах лимита.";
            else show();
          },
          "primary",
        );
        const segment = new Intl.Segmenter("ru");
        const fields = (["subject", "body", "last"] as const).map((key, i) => {
          const label = el("label", paper),
            counter = el("small", label),
            name = el(
              "span",
              label,
              "",
              ["", "Что произошло?", "Напоследок (необязательно)"][i],
            );
          const field = el("textarea", label);
          const max = [100, 1000, 500][i]!;
          field.rows = i === 1 ? 2 : 1;
          field.autocomplete = "off";
          field.spellcheck = false;
          field.oninput = (e) => {
            note[key] = field.value;
            if (e.isTrusted) effect("write");
            let n = 0;
            for (const part of segment.segment(field.value)) {
              if (part.segment && ++n > max) break;
            }
            counter.textContent = (n > max ? max + "+" : n) + " / " + max;
            field.setAttribute("aria-invalid", String(n > max));
            field.setAttribute("aria-describedby", "note-limit");
            submit.disabled = !!paper.querySelector("[aria-invalid=true]");
            error.textContent = submit.disabled
              ? "Сократи текст до указанного лимита."
              : "";
          };
          field.dispatchEvent(new Event("input"));
          return { name, field };
        });
        for (const cat of categories) {
          const b = button(tags, cat, () => {
            category = category === cat || cat === categories.at(-1) ? "" : cat;
            for (const tag of tags.children)
              tag.setAttribute(
                "aria-pressed",
                String(tag.textContent === category),
              );
            if (cat === categories.at(-1)) fields[0]!.field.focus();
            if (!submit.disabled) error.textContent = "";
          });
          b.setAttribute("aria-pressed", "false");
        }
        refreshText = () => {
          heading.textContent = words().title;
          fields[0]!.name.textContent = words().subject;
        };
        r.own(() => {
          for (const { field } of fields) {
            field.oninput = null;
            field.value = "";
          }
          note.subject = note.body = note.last = category = "";
        });
      }
      if (state === "before" || state === "after") {
        const h = title("");
        refreshText = () => {
          h.textContent =
            state === "before" ? words().rate : "Ну как оно теперь?";
        };
        const p = el("div", page, "panel"),
          out = el("div", p, "score"),
          caption = el("p", p),
          input = el("input", p, "scale");
        input.type = "range";
        input.min = "0";
        input.max = "10";
        input.value = String(
          state === "after" ? (machine.initialRating ?? 5) : 5,
        );
        input.setAttribute("aria-label", "Раздражение от 0 до 10");
        input.oninput = () => {
          const v = input.valueAsNumber;
          out.textContent = String(v);
          caption.textContent = levels[v]!;
          if (state === "before") sky.storm = v / 10;
        };
        input.dispatchEvent(new Event("input"));
        const ends = el("div", p, "row");
        el("span", ends, "", "0 · Спокойно");
        el("span", ends, "", "10 · На пределе");
        button(
          actions(),
          "Подтвердить",
          () => go({ type: "rate", value: input.valueAsNumber }, id),
          "primary",
        );
      }
      if (state === "release") {
        title("Теперь выпусти пар!");
        const p = el("div", page, "panel"),
          message = el(
            "p",
            p,
            "",
            "Удерживай кнопку или нажми один раз. Можно просто сказать пару слов.",
          );
        const yell = button(
          p,
          "АААААААА!",
          () => {
            if (!active && !ended) begin(false);
          },
          "primary yell",
        );
        const hint = el(
          "p",
          p,
          "",
          "Голос обрабатывается здесь, без записи. Достаточно обычной речи.",
        );
        const mic = button(p, "Включить микрофон", () => {
          if (active) {
            stopMic();
            return;
          }
          listening = true;
          audio(settings.value, true);
          active = true;
          yell.disabled = true;
          mic.textContent = "Стоп";
          hint.textContent = "Ожидаю микрофон…";
          stopMic = microphone(
            (v) => {
              meter(v);
              hint.textContent = "Слушаю · до 15 секунд";
            },
            (failed) => {
              listening = false;
              audio(settings.value, paused);
              active = false;
              mic.textContent = "Включить микрофон";
              yell.disabled = false;
              meter(0);
              hint.textContent = failed
                ? "Микрофон недоступен. Используй кнопку выше."
                : "Микрофон выключен.";
            },
          );
        });
        let active = false,
          ended = false,
          hold = false,
          frame = 0;
        function meter(n: number) {
          sky.storm = 0.16 + n * 0.84;
          yell.style.transform =
            "scale(" +
            (1 + n * (settings.value.motion === "full" ? 0.28 : 0.04)) +
            ")";
        }
        function finish() {
          if (!hold) return;
          hold = false;
          ended = true;
          cancelAnimationFrame(frame);
          meter(1);
          message.textContent = "Фух!";
          effect("thunder");
          r.delay(() => {
            if (!paused) next();
            else {
              ended = false;
              active = false;
              mic.disabled = false;
              meter(0);
            }
          }, 570);
        }
        function begin(manual: boolean) {
          if (active || ended) return;
          active = hold = true;
          mic.disabled = true;
          const t = performance.now();
          function tick() {
            if (paused) {
              hold = active = false;
              mic.disabled = false;
              meter(0);
              return;
            }
            const progress = Math.min(
              1,
              (performance.now() - t) / (manual ? 2300 : 900),
            );
            meter(progress);
            if (progress === 1) finish();
            else frame = requestAnimationFrame(tick);
          }
          tick();
        }
        yell.onpointerdown = (e) => {
          yell.setPointerCapture(e.pointerId);
          begin(true);
        };
        yell.onpointerup = finish;
        yell.onpointercancel = () => {
          if (!hold) return;
          cancelAnimationFrame(frame);
          active = hold = false;
          mic.disabled = false;
          meter(0);
        };
        yell.onkeydown = (e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            begin(true);
          }
        };
        yell.onkeyup = (e) => {
          if (e.key === " " || e.key === "Enter") finish();
        };
        r.own(() => {
          cancelAnimationFrame(frame);
          stopMic();
          stopMic = () => {};
        });
        const row = actions();
        button(row, "Дальше", next, "primary");
        button(row, "Пропустить", skip);
      }
      if (state === "choose") {
        title("Как попрощаемся?");
        const grid = el("div", page, "options");
        modes.forEach((m, i) => {
          const b = button(grid, "", () => {
            mode = m;
            go({ type: "choose", mode: m }, id);
          });
          icon(b, m);
          b.append(names[i]!);
        });
      }
      if (state === "destroy") {
        title(names[modes.indexOf(mode)]!);
        const hint = el(
          "p",
          page,
          "",
          [
            "Проведи по листу. Можно разорвать ещё дважды.",
            "Коснись листа в точке поджига.",
            "Потяни лист вниз к шредеру.",
            "Нажми красную кнопку.",
            "Нажми на лист, чтобы запустить ракету.",
            "Укажи на листе центр притяжения.",
          ][modes.indexOf(mode)],
        );
        const canvas = el("canvas", page, "sheet");
        canvas.setAttribute(
          "aria-label",
          "Твоя записка. Можно использовать кнопку под ней.",
        );
        const row = actions();
        const run = button(
          row,
          mode === "rocket"
            ? "Запустить"
            : mode === "blackHole"
              ? "Поглотить"
              : names[modes.indexOf(mode)]!,
          () => {},
          mode === "explosion" ? "primary red" : "primary",
        );
        run.disabled = true;
        button(row, "Пропустить", skip);
        void (async () => {
          const { paperScene } = await import("./paper");
          const render =
            mode === "tear" ? undefined : (await import("./effects")).render;
          if (r.signal.aborted) return;
          let launched = false;
          canvas.addEventListener("launch", () => {
            launched = true;
            hint.textContent = words().rocket;
          });
          const scene = paperScene(
            canvas,
            machine.note!,
            words().title,
            mode,
            () => paused,
            settings.value.motion !== "full",
            next,
            render,
          );
          r.own(scene.destroy);
          refreshText = () => {
            scene.configure(words().title, settings.value.motion !== "full");
            if (launched) hint.textContent = words().rocket;
          };
          run.disabled = false;
          run.onclick = () => {
            scene.play();
            if (settings.value.vibrate) navigator.vibrate?.(40);
          };
        })().catch(() => {
          hint.textContent =
            "Не удалось показать эффект. Можно продолжить без него.";
        });
      }
      if (state === "breathe") {
        title("Фух. Теперь выдыхай.");
        const panel = el("div", page, "panel"),
          orb = el("div", panel, "orb"),
          label = el("b", orb),
          count = el("p", panel);
        label.setAttribute("aria-live", "polite");
        const row = actions();
        let elapsed = 0,
          stamp = performance.now(),
          frame = 0,
          halt = false,
          free = false;
        const pause = button(row, "Пауза", () => {
          halt = !halt;
          pause.textContent = halt ? "Продолжить" : "Пауза";
        });
        const rhythm = button(row, "Свой ритм", () => {
          free = !free;
          rhythm.textContent = free ? "По таймеру" : "Свой ритм";
          pause.hidden = free;
          leave.textContent = free ? "Готово" : "Пропустить";
        });
        const leave = button(row, "Пропустить", next);
        const update = (now: number) => {
          if (!paused && !halt && !free) elapsed += Math.min(100, now - stamp);
          stamp = now;
          if (elapsed >= 30000) {
            next();
            return;
          }
          const phase = elapsed % 10000;
          const caption = free
            ? "Дыши"
            : halt
              ? "Пауза"
              : phase < 4000
                ? "Вдох"
                : "Выдох";
          if (label.textContent !== caption) label.textContent = caption;
          count.textContent = free
            ? "Дыши так, как тебе удобно"
            : "Цикл " +
              (1 + Math.floor(elapsed / 10000)) +
              " из 3 · " +
              Math.ceil((30000 - elapsed) / 1000) +
              " с";
          const scale =
            free || settings.value.motion === "minimal"
              ? 1
              : 0.74 +
                0.42 * (phase < 4000 ? phase / 4000 : (10000 - phase) / 6000);
          orb.style.transform = "scale(" + scale + ")";
          sky.sun = 0.63 + (0.37 * elapsed) / 30000;
          sky.storm = 0.26 * (1 - elapsed / 30000);
          frame = requestAnimationFrame(update);
        };
        update(stamp);
        r.own(() => cancelAnimationFrame(frame));
      }
      if (state === "result") {
        sky.boat = innerHeight > 870;
        const result = machine.result!,
          copy = feedback(result.difference);
        title("Фух!");
        const p = el("div", page, "panel");
        el("p", p, "", "Было → Стало");
        el("div", p, "stats", result.before + "/10 → " + result.after + "/10");
        el("h2", p, "", copy.delta);
        el("p", p, "", copy.message);
        effect("bird");
        r.delay(() => effect("bird"), 360);
        const row = el("div", p, "actions");
        button(
          row,
          "Отправить ещё что-нибудь",
          () => go({ type: "again" }, id),
          "primary",
        );
        button(row, "Подышать ещё", () => go({ type: "repeat" }, id));
        button(row, "Поделиться результатом", async () => {
          modal("Карточка результата");
          const preview = el("canvas", dialog, "preview");
          const buttons = el("div", dialog, "actions");
          let tall = false,
            file: File | undefined,
            rev = 0;
          const format = button(buttons, "Для Stories", () => {
            tall = !tall;
            format.textContent = tall ? "Квадрат" : "Для Stories";
            void draw();
          });
          const save = button(
            buttons,
            "Скачать PNG",
            () => {
              if (!file) return;
              const a = document.createElement("a");
              a.download = file.name;
              a.href = URL.createObjectURL(file);
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 3000);
            },
            "primary",
          );
          const share = button(buttons, "Поделиться", async () => {
            if (!file) return;
            try {
              await navigator.share({ files: [file] });
            } catch (e) {
              if ((e as Error).name !== "AbortError") share.hidden = true;
            }
          });
          async function draw() {
            const version = ++rev;
            save.disabled = true;
            share.hidden = true;
            try {
              const { card } = await import("./card");
              if (version !== rev || !dialog.open || !preview.isConnected)
                return;
              const ready = await card(
                preview,
                result.mode,
                result.before,
                result.after,
                tall,
              );
              if (version !== rev || !preview.isConnected) return;
              file = ready;
              save.disabled = false;
              share.hidden = !navigator.canShare?.({ files: [file] });
            } catch {
              if (preview.isConnected)
                el("p", dialog, "", "Не удалось подготовить карточку.");
            }
          }
          await draw();
        });
        button(row, "На сегодня хватит", home, "ghost");
      }
      audio(settings.value, paused || listening, sky.sun > 0);
      refreshText();
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    },
    pause() {
      root.dataset.paused = "true";
    },
    resume() {
      delete root.dataset.paused;
    },
    exit() {
      refreshText = () => {};
      main.replaceChildren();
      delete root.dataset.scene;
    },
  });
}
function unlockAudio() {
  audio(settings.value, paused || listening, sky.sun > 0);
  if (navigator.userActivation?.hasBeenActive) {
    document.removeEventListener("click", unlockAudio);
    document.removeEventListener("keydown", unlockAudio);
  }
}
document.addEventListener("click", unlockAudio);
document.addEventListener("keydown", unlockAudio);
document.addEventListener("visibilitychange", sync);
window.addEventListener("pagehide", () => {
  paused = true;
  dialog.close();
  audio(settings.value, true);
  machine.dispatch({ type: "reset", confirmed: true }, machine.version);
  manager.close();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) {
    sync();
    show();
  }
});
show();
if (
  location.protocol !== "file:" &&
  import.meta.env.PROD &&
  "serviceWorker" in navigator
) {
  const info = el("small", document.body, "offline");
  void registerOffline(info).catch(() => {
    info.textContent = "Онлайн-режим";
  });
}

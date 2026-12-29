import { landscape } from "./sky";
import "./styles.css";
import { StateMachine } from "./core/StateMachine";
import { SceneManager } from "./core/SceneManager";
import { Settings } from "./settings/Settings";
const session = new StateMachine();
const manager = new SceneManager();
const settings = new Settings(
  () => window.localStorage,
  matchMedia("(prefers-reduced-motion: reduce)").matches,
);
landscape(document.querySelector("#sky")!, () => settings.value);
const root = document.documentElement;
function open() {
  manager.setPaused(document.hidden);
  manager.show({
    enter(resources) {
      root.dataset.motion = settings.value.motion;
      root.dataset.scene = session.state;
      document.querySelector("#status")!.textContent =
        "Основа приложения готова";
      document.addEventListener(
        "visibilitychange",
        () => manager.setPaused(document.hidden),
        { signal: resources.signal },
      );
    },
    pause() {
      root.dataset.paused = "true";
    },
    resume() {
      delete root.dataset.paused;
    },
    exit() {
      delete root.dataset.paused;
      delete root.dataset.scene;
    },
  });
}
window.addEventListener("pagehide", () => {
  session.dispatch({ type: "reset", confirmed: true }, session.version);
  manager.close();
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) open();
});
open();

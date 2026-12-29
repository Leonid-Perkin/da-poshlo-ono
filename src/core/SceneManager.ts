export class Resources {
  #controller = new AbortController();
  #cleanups: (() => void)[] = [];
  get signal() {
    return this.#controller.signal;
  }
  own(dispose: () => void) {
    if (this.signal.aborted) dispose();
    else this.#cleanups.push(dispose);
  }
  delay(fn: () => void, ms: number) {
    const id = setTimeout(() => {
      if (!this.signal.aborted) fn();
    }, ms);
    this.own(() => clearTimeout(id));
  }
  dispose() {
    if (this.signal.aborted) return;
    this.#controller.abort();
    const errors: unknown[] = [];
    for (const fn of this.#cleanups.splice(0).reverse()) {
      try {
        fn();
      } catch (e) {
        errors.push(e);
      }
    }
    if (errors.length) throw new AggregateError(errors, "Ошибка очистки");
  }
}
export interface Scene {
  enter(resources: Resources): void;
  pause(): void;
  resume(): void;
  exit(): void;
}
export class SceneManager {
  #active?: { scene: Scene; resources: Resources };
  #paused = false;
  show(scene: Scene) {
    this.close();
    const resources = new Resources();
    this.#active = { scene, resources };
    try {
      scene.enter(resources);
      if (this.#paused) scene.pause();
    } catch (error) {
      this.close();
      throw error;
    }
  }
  setPaused(value: boolean) {
    if (this.#paused === value) return;
    this.#paused = value;
    try {
      if (value) this.#active?.scene.pause();
      else this.#active?.scene.resume();
    } catch (error) {
      this.close();
      throw error;
    }
  }
  close() {
    const current = this.#active;
    this.#active = undefined;
    if (current)
      try {
        current.scene.exit();
      } finally {
        current.resources.dispose();
      }
  }
}

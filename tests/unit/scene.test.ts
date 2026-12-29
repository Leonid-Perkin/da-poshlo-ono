import { expect, test, vi } from "vitest";
import { SceneManager, Resources } from "../../src/core/SceneManager";
test("20 transitions, pause and disposal", () => {
  const manager = new SceneManager();
  let live = 0;
  const pause = vi.fn(),
    resume = vi.fn(),
    exit = vi.fn();
  for (let i = 0; i < 20; i++) {
    manager.show({
      enter(r) {
        live++;
        r.own(() => {
          live--;
        });
      },
      pause,
      resume,
      exit,
    });
    expect(live).toBe(1);
    manager.setPaused(true);
    manager.setPaused(true);
    manager.setPaused(false);
  }
  manager.close();
  manager.close();
  expect(live).toBe(0);
  for (const fn of [pause, resume, exit]) expect(fn).toHaveBeenCalledTimes(20);
});
test("error on enter or exit still cleans up", () => {
  const manager = new SceneManager();
  const release = vi.fn();
  for (const fail of ["enter", "exit"]) {
    expect(() => {
      manager.show({
        enter(r) {
          r.own(release);
          if (fail === "enter") throw Error("enter");
        },
        pause: vi.fn(),
        resume: vi.fn(),
        exit() {
          if (fail === "exit") throw Error("exit");
        },
      });
      manager.close();
    }).toThrow(fail);
    manager.close();
  }
  expect(release).toHaveBeenCalledTimes(2);
});
test("cancellation and late cleanup", () => {
  vi.useFakeTimers();
  try {
    const resources = new Resources(),
      fn = vi.fn(),
      free = vi.fn();
    resources.delay(fn, 1);
    resources.own(free);
    resources.own(() => {
      throw Error("cleanup");
    });
    expect(() => resources.dispose()).toThrow();
    resources.dispose();
    resources.own(free);
    vi.runAllTimers();
    expect(resources.signal.aborted).toBe(true);
    expect(fn).not.toHaveBeenCalled();
    expect(free).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});

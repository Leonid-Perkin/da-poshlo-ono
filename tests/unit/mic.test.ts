import { expect, vi, test, afterEach } from "vitest";
import { microphone } from "../../src/sound";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
test("поток закрывается через 15 секунд и не подключается к выходу", async () => {
  vi.useFakeTimers();
  const stop = vi.fn(),
    close = vi.fn(async () => {}),
    finish = vi.fn(),
    connect = vi.fn();
  vi.stubGlobal("navigator", {
    mediaDevices: {
      getUserMedia: async () => {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        return { getTracks: () => [{ stop }] };
      },
    },
  });
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const node = { getFloatTimeDomainData: vi.fn() };
  vi.stubGlobal(
    "AudioContext",
    class {
      createAnalyser() {
        return node;
      }
      createMediaStreamSource() {
        return { connect };
      }
      resume() {
        return Promise.resolve();
      }
      close = close;
    },
  );
  const cancel = microphone(vi.fn(), finish);
  await vi.advanceTimersByTimeAsync(17999);
  expect(stop).not.toHaveBeenCalled();
  expect(connect).toHaveBeenCalledWith(node);
  await vi.advanceTimersByTimeAsync(1);
  cancel();
  expect(stop).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(1);
  expect(finish).toHaveBeenCalledWith(false);
});

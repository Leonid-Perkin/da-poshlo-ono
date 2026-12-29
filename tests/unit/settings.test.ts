import { expect, test } from "vitest";
import { Settings, key } from "../../src/settings/Settings";
function fixture(raw = "") {
  const map = new Map([
    [key, raw],
    ["other", "keep"],
  ]);
  const open = () => ({
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
    removeItem: (k: string) => map.delete(k),
  });
  return { map, open };
}
test("only whitelisted fields persist", () => {
  const { map, open } = fixture();
  const s = new Settings(open);
  const change = {
    volume: 0,
    quality: "low" as const,
    note: "secret-marker",
    before: 4,
  };
  s.update(change);
  expect(map.get(key)).not.toContain("secret-marker");
  expect(new Settings(open).value).toEqual({
    volume: 0,
    quality: "low",
    sound: true,
    motion: "full",
    softLanguage: false,
    vibrate: false,
  });
  expect(new Settings(open, true).value.motion).toBe("minimal");
  s.reset();
  expect([...map]).toEqual([["other", "keep"]]);
});
test.each([
  "{",
  "null",
  '{"version":2,"data":{"volume":0}}',
  '{"version":1,"data":{"volume":101,"sound":5,"vibrate":"true","motion":"invalid","quality":0,"note":"bad"}}',
])("invalid settings %s", (raw) => {
  expect(new Settings(fixture(raw).open).value).toEqual(
    new Settings(fixture().open).value,
  );
});
test("storage unavailable or full", () => {
  function fail(): never {
    throw Error("access denied");
  }
  for (const open of [
    fail,
    () => ({ getItem: fail, setItem: fail, removeItem: fail }),
    () => ({ getItem: () => null, setItem: fail, removeItem: fail }),
  ]) {
    const s = new Settings(open);
    s.update({ volume: 1 });
    expect(s.value.volume).toBe(1);
    s.reset();
    expect(s.value.volume).toBe(40);
  }
});

test("sound defaults to on and preserves explicit mute", () => {
  const { open } = fixture();
  const s = new Settings(open);
  expect(s.value.sound).toBe(true);
  s.update({ sound: false });
  expect(new Settings(open).value.sound).toBe(false);
  s.reset();
  expect(s.value.sound).toBe(true);
});

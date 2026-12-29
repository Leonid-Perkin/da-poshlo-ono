import { expect, test } from "vitest";
import { StateMachine, modes } from "../../src/core/StateMachine";
const path = [
  ["welcome", { type: "start" }],
  ["note", { type: "submit", note: { subject: "тест" } }],
  ["before", { type: "rate", value: 0 }],
  ["release", { type: "done" }],
  ["choose", { type: "choose", mode: "tear" }],
  ["destroy", { type: "done" }],
  ["breathe", { type: "done" }],
  ["after", { type: "rate", value: 10 }],
  ["result", { type: "share" }],
] as const;
function at(state: string) {
  const m = new StateMachine();
  for (const [from, event] of path) {
    if (state === from) break;
    expect(m.dispatch(event, m.version)).toBe(true);
  }
  return m;
}
test.each(
  path.map(([from, event], i) => ({
    from,
    event,
    to: path[i + 1]?.[0] ?? "result",
  })),
)("$from to $to", ({ from, event, to }) => {
  const m = at(from);
  expect(m.state).toBe(from);
  const version = m.version;
  expect(
    m.dispatch({ type: from === "welcome" ? "again" : "start" }, version),
  ).toBe(false);
  expect(m.dispatch(event, version)).toBe(true);
  expect(m.state).toBe(to);
  if (from !== "result") expect(m.dispatch(event, version)).toBe(false);
  if (from === "destroy") expect(m.note).toBeUndefined();
  if (m.note) expect(m.dispatch({ type: "reset" }, m.version)).toBe(false);
  expect(m.dispatch({ type: "reset", confirmed: true }, m.version)).toBe(true);
  expect(m.state).toBe("welcome");
  expect(m.note).toBeUndefined();
  expect(m.result).toBeUndefined();
});
test.each([
  ["release", "choose"],
  ["destroy", "breathe"],
  ["breathe", "after"],
])("skip %s", (from, to) => {
  const m = at(from);
  m.dispatch({ type: "skip" }, m.version);
  expect(m.state).toBe(to);
  if (from === "destroy") expect(m.note).toBeUndefined();
});
test("repeat, restart and stale callbacks", () => {
  const m = at("result");
  expect(m.result?.difference).toBe(-10);
  m.dispatch({ type: "repeat" }, m.version);
  expect(m.state).toBe("breathe");
  const version = m.version;
  m.dispatch({ type: "done" }, version);
  m.dispatch({ type: "rate", value: 0 }, m.version);
  expect(m.result).toEqual({
    mode: "tear",
    before: 0,
    after: 0,
    difference: 0,
  });
  m.dispatch({ type: "repeat" }, m.version);
  expect(m.dispatch({ type: "done" }, version)).toBe(false);
  m.dispatch({ type: "skip" }, m.version);
  m.dispatch({ type: "rate", value: 5 }, m.version);
  m.dispatch({ type: "again" }, m.version);
  expect(m.state).toBe("note");
  expect(m.result).toBeUndefined();
});
test("validate inputs and modes", () => {
  const m = at("note");
  for (const subject of ["  ", "я".repeat(101)])
    expect(m.dispatch({ type: "submit", note: { subject } }, m.version)).toBe(
      false,
    );
  expect(
    m.dispatch(
      { type: "submit", note: { subject: "👩‍🚀".repeat(100) } },
      m.version,
    ),
  ).toBe(true);
  for (const value of [-1, 11, 0.5, NaN])
    expect(m.dispatch({ type: "rate", value }, m.version)).toBe(false);
  for (const mode of modes) {
    const n = at("choose");
    expect(n.dispatch({ type: "choose", mode }, n.version)).toBe(true);
  }
});

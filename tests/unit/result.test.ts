import { test, expect } from "vitest";
import { feedback } from "../../src/text";
import { StateMachine } from "../../src/core/StateMachine";
test("121 независимая пара оценок и очистка записки", () => {
  for (let a = 0; a <= 10; a++)
    for (let b = 0; b <= 10; b++) {
      const m = new StateMachine();
      for (const event of [
        { type: "start" },
        { type: "submit", note: { subject: "тест" } },
        { type: "rate", value: a },
        { type: "skip" },
        { type: "choose", mode: "burn" },
        { type: "done" },
        { type: "skip" },
        { type: "rate", value: b },
      ] as const)
        expect(m.dispatch(event, m.version)).toBe(true);
      expect(m.note).toBeUndefined();
      expect(m.result?.difference).toBe(a - b);
      const d = feedback(a - b).delta;
      expect(d).toContain(
        a === b ? "Без изменений" : a > b ? "легче" : "выросло",
      );
      if (a !== b) expect(d).toContain(String(Math.abs(a - b)));
    }
});

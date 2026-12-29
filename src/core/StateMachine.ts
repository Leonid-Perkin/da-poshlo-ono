export type State =
  | "welcome"
  | "note"
  | "before"
  | "release"
  | "choose"
  | "destroy"
  | "breathe"
  | "after"
  | "result";
export const modes = [
  "tear",
  "burn",
  "shredder",
  "explosion",
  "rocket",
  "blackHole",
] as const;
type Mode = (typeof modes)[number];
export type Note = {
  subject?: string;
  body?: string;
  last?: string;
  category?: string;
};
type Action =
  | { type: "start" | "done" | "skip" | "share" | "again" | "repeat" }
  | { type: "reset"; confirmed?: boolean }
  | { type: "submit"; note: Note }
  | { type: "rate"; value: number }
  | { type: "choose"; mode: Mode };
const segmenter = new Intl.Segmenter("ru");
function fits(text: string | undefined, max: number) {
  if (text === undefined) return true;
  let count = 0;
  for (const part of segmenter.segment(text))
    if (part.segment && ++count > max) return false;
  return true;
}
function valid(n: Note) {
  return (
    !!(n.subject?.trim() || n.body?.trim() || n.category?.trim()) &&
    fits(n.subject, 100) &&
    fits(n.body, 1000) &&
    fits(n.last, 500)
  );
}
export class StateMachine {
  #state: State = "welcome";
  #version = 0;
  #note?: Note;
  #before?: number;
  #after?: number;
  #mode?: Mode;
  get state() {
    return this.#state;
  }
  get version() {
    return this.#version;
  }
  get note() {
    return this.#note && { ...this.#note };
  }
  get initialRating() {
    return this.#before;
  }
  get result() {
    if (
      this.#state !== "result" ||
      this.#before === undefined ||
      this.#after === undefined ||
      !this.#mode
    )
      return;
    return {
      before: this.#before,
      after: this.#after,
      mode: this.#mode,
      difference: this.#before - this.#after,
    };
  }
  #go(state: State) {
    this.#state = state;
    this.#version++;
    return true;
  }
  #clear(state: "welcome" | "note") {
    this.#note = this.#before = this.#after = this.#mode = undefined;
    return this.#go(state);
  }
  dispatch(action: Action, version: number) {
    if (version !== this.#version) return false;
    if (action.type === "reset") {
      if (this.#note && !action.confirmed) return false;
      return this.#clear("welcome");
    }
    switch (this.#state) {
      case "welcome":
        return action.type === "start" && this.#go("note");
      case "note":
        if (action.type !== "submit" || !valid(action.note)) return false;
        this.#note = { ...action.note };
        return this.#go("before");
      case "before":
      case "after":
        if (
          action.type !== "rate" ||
          !Number.isInteger(action.value) ||
          action.value < 0 ||
          action.value > 10
        )
          return false;
        if (this.#state === "before") {
          this.#before = action.value;
          return this.#go("release");
        }
        this.#after = action.value;
        return this.#go("result");
      case "release":
        return (
          (action.type === "done" || action.type === "skip") &&
          this.#go("choose")
        );
      case "choose":
        if (action.type !== "choose" || !modes.includes(action.mode))
          return false;
        this.#mode = action.mode;
        return this.#go("destroy");
      case "destroy":
        if (action.type !== "done" && action.type !== "skip") return false;
        this.#note = undefined;
        return this.#go("breathe");
      case "breathe":
        return (
          (action.type === "done" || action.type === "skip") &&
          this.#go("after")
        );
      case "result":
        if (action.type === "again") return this.#clear("note");
        if (action.type === "repeat") {
          this.#after = undefined;
          return this.#go("breathe");
        }
        return action.type === "share";
    }
  }
}

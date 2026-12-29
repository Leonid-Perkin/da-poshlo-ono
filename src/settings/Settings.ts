export const key = "da-poshlo-ono:settings";
export interface Preferences {
  sound: boolean;
  volume: number;
  softLanguage: boolean;
  quality: "auto" | "low" | "medium" | "high";
  motion: "full" | "reduced" | "minimal";
  vibrate: boolean;
}
function pick(raw: unknown, base: Preferences): Preferences {
  const result = { ...base };
  if (!raw || typeof raw !== "object") return result;
  const value = raw as Record<string, unknown>;
  for (const k of ["sound", "softLanguage", "vibrate"] as const)
    if (typeof value[k] === "boolean") result[k] = value[k];
  const { volume, quality, motion } = value;
  if (
    typeof volume === "number" &&
    Number.isInteger(volume) &&
    volume >= 0 &&
    volume <= 100
  )
    result.volume = volume;
  if (
    quality === "auto" ||
    quality === "low" ||
    quality === "medium" ||
    quality === "high"
  )
    result.quality = quality;
  if (motion === "full" || motion === "minimal" || motion === "reduced")
    result.motion = motion;
  return result;
}
export class Settings {
  #defaults: Preferences;
  #value: Preferences;
  #storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">;
  constructor(
    storage: () => Pick<Storage, "getItem" | "setItem" | "removeItem">,
    reduce = false,
  ) {
    this.#defaults = {
      sound: false,
      volume: 40,
      softLanguage: false,
      quality: "auto",
      motion: reduce ? "minimal" : "full",
      vibrate: false,
    };
    this.#value = { ...this.#defaults };
    let raw: string | null;
    try {
      this.#storage = storage();
      raw = this.#storage.getItem(key);
    } catch {
      this.#storage = undefined;
      return;
    }
    if (raw)
      try {
        const item = JSON.parse(raw);
        if (item?.version === 1) this.#value = pick(item.data, this.#defaults);
      } catch {
        /* Ignore invalid JSON and allow a fresh write. */
      }
    if (reduce) this.#value.motion = "minimal";
  }
  get value() {
    return { ...this.#value };
  }
  update(change: Partial<Preferences>) {
    this.#value = pick(change, this.#value);
    try {
      this.#storage?.setItem(
        key,
        JSON.stringify({ version: 1, data: this.#value }),
      );
    } catch {
      /* Memory retains current settings. */
    }
  }
  reset() {
    this.#value = { ...this.#defaults };
    try {
      this.#storage?.removeItem(key);
    } catch {
      /* Access may be restricted. */
    }
  }
}

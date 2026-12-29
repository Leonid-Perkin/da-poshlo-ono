import { defineConfig } from "vite";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { PNG } from "pngjs";
function icon(n: number) {
  const png = new PNG({ width: n, height: n });
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i * 100) / n,
        y = (j * 100) / n;
      let color = [16, 29, 57];
      if (y <= 60 && y >= 20 + Math.abs(x - 52) * 1.5) color = [255, 242, 204];
      if (y < 75 && y > 40 + (x - 8) * 0.53 && x > 8 + (y - 40) * 0.54)
        color = [255, 218, 128];
      if (y < 75 && y > 40 + (92 - x) * 0.54 && x < 92 - (y - 40) * 0.51)
        color = [255, 170, 55];
      png.data.set([...color, 255], 4 * (j * n + i));
    }
  return PNG.sync.write(png);
}
export default defineConfig({
  build: { assetsInlineLimit: 0 },
  base: "/da-poshlo-ono/",
  plugins: [
    {
      name: "offline-shell",
      apply: "build",
      writeBundle({ dir }) {
        if (!dir) return;
        writeFileSync(join(dir, "LICENSE.txt"), readFileSync("LICENSE"));
        for (const n of [192, 512])
          writeFileSync(join(dir, "boat-" + n + ".png"), icon(n));
        const files = readdirSync(dir, { recursive: true, encoding: "utf8" })
          .filter(
            (f) =>
              /\.(?:html|css|js|webmanifest|svg|png|woff2)$/.test(f) &&
              f !== "sw.js",
          )
          .sort();
        const hash = createHash("sha256");
        for (const f of files)
          hash.update(f).update(readFileSync(join(dir, f)));
        const source = readFileSync("scripts/offline.js", "utf8");
        hash.update(source);
        writeFileSync(
          join(dir, "sw.js"),
          'const VERSION="' +
            hash.digest("hex").slice(0, 16) +
            '", FILES=' +
            JSON.stringify(files.map((file) => file.replaceAll("\\", "/"))) +
            ";\n" +
            source,
        );
      },
    },
  ],
});

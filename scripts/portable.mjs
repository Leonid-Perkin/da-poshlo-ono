import { build } from "vite";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { Buffer } from "node:buffer";
const result = await build({
  configFile: false,
  base: "./",
  build: {
    write: false,
    assetsInlineLimit: 1000000,
    cssCodeSplit: false,
    modulePreload: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const files = result.output;
const script = files.find((x) => x.type === "chunk").code;
const styles = files.find((x) => x.fileName.endsWith(".css")).source;
const hash = (x) =>
  "'sha256-" + createHash("sha256").update(x).digest("base64") + "'";
const icon = Buffer.from(readFileSync("public/boat.svg")).toString("base64");
const notices = ["LICENSE", "public/VITE-LICENSE.txt", "public/NOTICES.txt"]
  .map((n) => readFileSync(n, "utf8"))
  .join("\n")
  .replaceAll("--", "—");
const html = readFileSync("index.html", "utf8")
  .replace(/<link [^>]+>/g, "")
  .replace(
    /content="default-src[^"]+"/,
    () =>
      `content="default-src 'none'; script-src ${hash(script)}; style-src ${hash(styles)}; font-src data:; img-src data:; object-src 'none'; base-uri 'none'; form-action 'none'"`,
  )
  .replace(
    "</head>",
    () =>
      `<link rel="icon" href="data:image/svg+xml;base64,${icon}"><style>${styles}</style></head>`,
  )
  .replace(
    /<script[^>]*><\/script>/,
    () => `<script type="module">${script}</script>`,
  );
mkdirSync("dist-portable", { recursive: true });
writeFileSync(
  "dist-portable/da-poshlo-ono.html",
  html + "\n<!--\n" + notices + "\n-->",
);

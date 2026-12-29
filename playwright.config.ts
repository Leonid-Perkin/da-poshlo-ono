import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  webServer: [
    {
      command:
        "vite build --outDir dist-pages && vite preview --outDir dist-pages --host 127.0.0.1 --port 4181 --strictPort",
      url: "http://127.0.0.1:4181/da-poshlo-ono/",
    },
    {
      command:
        "vite build --base / --outDir dist-root && vite preview --bypass-lock --base / --outDir dist-root --host 127.0.0.1 --port 4182 --strictPort",
      url: "http://127.0.0.1:4182/",
    },
  ],
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: { executablePath: process.env.CHROMIUM_PATH },
      },
    },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});

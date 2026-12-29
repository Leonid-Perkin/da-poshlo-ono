import { test, expect } from "@playwright/test";
for (const url of [
  "http://127.0.0.1:4181/da-poshlo-ono/",
  "http://127.0.0.1:4182/",
]) {
  test("production " + url, async ({ page }) => {
    const errors: string[] = [];
    const loaded: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("requestfailed", (req) => errors.push(req.url()));
    page.on("response", (response) => {
      if (!response.ok() || !response.url().startsWith(url))
        errors.push(response.url());
      loaded.push(response.request().resourceType());
    });
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.addInitScript(() => {
      document.addEventListener("securitypolicyviolation", () => {
        document.documentElement.dataset.violation = "true";
      });
      if (navigator.mediaDevices)
        navigator.mediaDevices.getUserMedia = async () => {
          document.documentElement.dataset.violation = "true";
          throw Error("mic");
        };
    });
    await page.goto(url);
    await expect(
      page.getByRole("button", { name: "Меня заебало" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-scene", "welcome");
    await expect(page.locator("body")).toHaveCSS("color", "rgb(248, 248, 242)");
    await expect(
      page.locator('meta[http-equiv="Content-Security-Policy"]'),
    ).toHaveAttribute("content", /object-src 'none'/);
    expect(loaded).toEqual(expect.arrayContaining(["script", "stylesheet"]));
    expect(errors).toEqual([]);
    expect(
      await page.locator("html").getAttribute("data-violation"),
    ).toBeNull();
    await page.evaluate(() =>
      window.dispatchEvent(new PageTransitionEvent("pagehide")),
    );
    await expect(page.locator("html")).not.toHaveAttribute(
      "data-scene",
      "welcome",
    );
    await page.evaluate(() =>
      window.dispatchEvent(
        new PageTransitionEvent("pageshow", { persisted: true }),
      ),
    );
    await expect(page.locator("html")).toHaveAttribute("data-scene", "welcome");
  });
}

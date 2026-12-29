import { expect, test } from "@playwright/test";
import { names } from "../../src/text";
const url = "http://127.0.0.1:4181/da-poshlo-ono/";
test("шесть сценариев и приватность", async ({
  page,
  context,
  browserName,
}) => {
  test.setTimeout(120000);
  const marker = "PRIVATE_TEST_321";
  const leaks: string[] = [];
  page.on("pageerror", (err) => leaks.push(err.message));
  page.on("console", (m) => {
    if (m.text().includes(marker) || m.type() === "error") leaks.push(m.text());
  });
  page.on("request", (req) => {
    if (
      !req.url().startsWith(url) ||
      JSON.stringify([req.url(), req.headers(), req.postData()]).includes(
        marker,
      )
    )
      leaks.push(req.url());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  if (browserName === "chromium") {
    await expect(page.locator(".offline")).toHaveText("Готово офлайн", {
      timeout: 15000,
    });
    await context.setOffline(true);
    await page.reload();
  }
  await click("Без мата");
  await click("С меня хватит");
  for (const [i, name] of names.entries()) {
    await page
      .locator("textarea")
      .first()
      .fill("<img onerror=alert()> " + marker);
    await click("Дальше");
    await page.locator(".scale").press("End");
    await click("Подтвердить");
    await click("Пропустить");
    await click(name);
    await click(i === 4 ? "Запустить" : i === 5 ? "Поглотить" : name);
    await expect(page.locator("html")).toHaveAttribute("data-scene", "breathe");
    await click("Пропустить");
    await page.locator(".scale").press("Home");
    await click("Подтвердить");
    await expect(page.locator(".stats")).toHaveText("10/10 → 0/10");
    expect(
      await page.evaluate(() =>
        JSON.stringify([
          localStorage,
          sessionStorage,
          document.body.innerText,
          location.href,
        ]),
      ),
    ).not.toContain(marker);
    if (i === 0) {
      await click("Поделиться результатом");
      await expect(page.getByText("Скачать PNG")).toBeEnabled();
      await click("Для Stories");
      await expect(page.locator(".preview")).toHaveAttribute("height", "1920");
      await click("Закрыть");
    }
    await click(i === 5 ? "На сегодня хватит" : "Отправить ещё что-нибудь");
  }
  expect(leaks).toEqual([]);
});

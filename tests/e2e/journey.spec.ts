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
test("голос, отказ, позднее разрешение, клавиатура и повтор", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let attempts = 0;
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          if (!attempts++) throw Error("denied");
          return new Promise((resolve) => {
            document.addEventListener(
              "late",
              () =>
                resolve({
                  getTracks: () => [
                    {
                      stop() {
                        document.documentElement.dataset.stopped = "yes";
                      },
                    },
                  ],
                }),
              { once: true },
            );
          });
        },
      },
    });
  });
  await page.goto(url);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Меня заебало");
  await click("Работа");
  await click("Дальше");
  await click("Подтвердить");
  await click("Включить микрофон");
  await expect(page.getByText(/Микрофон недоступен/)).toBeVisible();
  await click("Включить микрофон");
  await click("Пропустить");
  await page.evaluate(() => document.dispatchEvent(new Event("late")));
  await expect(page.locator("html")).toHaveAttribute("data-stopped", "yes");
  await click("Разорвать");
  await click("Пропустить");
  await click("Пауза");
  await click("Продолжить");
  await click("Свой ритм");
  await click("Готово");
  await click("Подтвердить");
  await click("Подышать ещё");
  await click("Пропустить");
  await click("Подтвердить");
  await click("Отправить ещё что-нибудь");
  await click("Учёба");
  await click("Дальше");
  await click("Подтвердить");
  await page.locator(".yell").press("Space");
  await expect(page.locator(".options")).toBeVisible();
});
test("лимит сохраняется при смене темы, отмена жеста и шкала после", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto(url);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Меня заебало");
  const field = page.locator("textarea").first();
  await field.fill("я".repeat(101));
  await click("Работа");
  await expect(page.getByRole("alert")).toContainText("Сократи");
  await expect(page.getByRole("button", { name: "Дальше" })).toBeDisabled();
  await field.fill("я".repeat(100));
  await click("Дальше");
  await page.locator(".scale").press("End");
  await click("Подтвердить");
  const yell = page.locator(".yell");
  await yell.focus();
  await page.keyboard.down("Space");
  await yell.dispatchEvent("pointercancel");
  await page.keyboard.up("Space");
  await expect(
    page.getByRole("button", { name: "Включить микрофон" }),
  ).toBeEnabled();
  await click("Пропустить");
  await click("Сжечь");
  await click("Пропустить");
  await expect(page.locator(".orb")).toBeVisible();
  await click("Пропустить");
  await expect(page.locator(".scale")).toHaveValue("10");
});
test("восстановление удалённого кэша и автономная навигация с параметрами", async ({
  page,
  context,
  browserName,
}) => {
  if (browserName !== "chromium") {
    await page.goto(url + "?open=1");
    await expect(page.locator(".hero")).toBeVisible();
    return;
  }
  await page.goto(url);
  const ready = () =>
    expect(page.locator(".offline")).toHaveText("Готово офлайн", {
      timeout: 15000,
    });
  await ready();
  const count = await page.evaluate(async () => {
    const n = (await caches.keys()).find((k) =>
      k.startsWith("da-poshlo-ono:"),
    )!;
    const total = (await (await caches.open(n)).keys()).length;
    await caches.delete(n);
    return total;
  });
  expect(count).toBeGreaterThan(5);
  await page.reload();
  await ready();
  const restored = await page.evaluate(async () => {
    const n = (await caches.keys()).find((k) =>
      k.startsWith("da-poshlo-ono:"),
    )!;
    return (await (await caches.open(n)).keys()).length;
  });
  expect(restored).toEqual(count);
  await context.setOffline(true);
  await page.goto(url + "?open=1");
  await expect(page.locator(".hero")).toBeVisible();
});

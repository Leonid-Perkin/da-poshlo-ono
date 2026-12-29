export async function registerOffline(info: HTMLElement) {
  const sw = navigator.serviceWorker;
  const reg = await sw.register(import.meta.env.BASE_URL + "sw.js");
  let pending: MessagePort | undefined;
  function check() {
    pending?.close();
    info.textContent = "Онлайн-режим";
    if (reg.waiting) {
      info.textContent = "Обновление после закрытия вкладок";
      return;
    }
    const controller = sw.controller;
    if (
      !controller ||
      controller.scriptURL !== new URL("sw.js", reg.scope).href
    )
      return;
    const channel = new MessageChannel();
    pending = channel.port1;
    channel.port1.onmessage = (e) => {
      if (pending !== channel.port1) return;
      if (e.data === true) info.textContent = "Готово офлайн";
      channel.port1.close();
    };
    controller.postMessage("check-shell", [channel.port2]);
  }
  function observe() {
    const worker = reg.installing;
    if (worker) worker.addEventListener("statechange", check);
  }
  reg.addEventListener("updatefound", observe);
  sw.addEventListener("controllerchange", check);
  addEventListener("online", check);
  addEventListener("offline", check);
  addEventListener("pageshow", check);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) check();
  });
  observe();
  check();
}

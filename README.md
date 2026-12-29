# Да пошло оно!

Stage 0 — техническая основа статического приложения. На странице доступны название и статус инициализации. Пользовательские сцены появятся после приёмки Foundation.

## Запуск

Нужны Node.js 24.24.0 и npm 11.21.3 (версия локальной проверки). В чистой копии выполните `npm ci`, затем `npm run dev`. Откройте показанный Vite адрес с путём /da-poshlo-ono/. Для проверки production используйте `npm run build` и `npx vite preview`. Сборка для корня собственного домена — `npm run build -- --base /`.

## Проверки

```sh
npm run secrets
npm ci
npm run typecheck
npm run lint
npm run format:check
npm run test:unit
npm run build
npx playwright install --with-deps chromium firefox webkit
npm run test:e2e
npm audit
```

Установка системных библиотек может запросить повышенные права. При уже подготовленной ОС достаточно `npx playwright install chromium firefox webkit`. Для проверки со своим Chromium можно передать абсолютный путь через CHROMIUM_PATH. Оставьте порты 4181 и 4182 свободными. Playwright собирает две независимые версии и поднимает локальные серверы предпросмотра. Проверка секретов ищет типовые ключи в файлах рабочей копии без передачи содержимого. Она не проверяет историю и не гарантирует обнаружение всех форматов.

## Работа с проектом

PR foundation → develop. Каждый PR проверяется CI. Публикация отделена от CI, допускает только ручной запуск из main с явным PAGES_ENABLED и отдельным решением владельца. В Foundation публикация не выполняется.

- [ТЗ](docs/requirements.md)
- [Устройство приложения](docs/architecture.md)
- [Матрица приёмки](docs/traceability.md)
- [Apache-2.0](LICENSE)
- [Сторонние компоненты](THIRD_PARTY_NOTICES.md)

<div align="center">

# 🌍 Events Platform

**Платформа для иностранцев в России: создавайте и находите мероприятия**

Нетворкинг · обмен языками · спорт · походы · еда · ночная жизнь · бизнес · культура · туризм · учёба

Монорепозиторий: API на NestJS + фронтенд на Next.js

</div>

---

## ✨ Возможности

- 👤 **Профили** — аватар, страна, языки общения, описание, история участия и созданные мероприятия
- 📅 **Мероприятия** — создание/редактирование/удаление, город, дата и время, геолокация и адрес, фото, языки общения, лимит участников, категории
- 🔒 **Три уровня приватности** — `Public` (открытое вступление), `Request Access` (по одобрению организатора), `Private` (только по ссылке-приглашению)
- 🗺️ **Скрытие точного адреса** до подтверждения участия
- 🔎 **Поиск и фильтры** — по городу, категории, языку, датам
- 💬 **Встроенный чат** мероприятия в реальном времени (WebSocket)
- ⭐ **Рейтинги и отзывы** на организаторов
- 🛡️ **Модерация** — жалобы, блокировка пользователей, скрытие контента, журнал действий
- 🔔 **Уведомления** и панель организатора
- 🌐 **Двуязычный интерфейс** EN/RU (готов к RTL)

---

## 🧱 Технологии

| Слой | Технологии |
|------|-----------|
| **Фронтенд** | Next.js (App Router) · React · TypeScript · Tailwind · next-intl |
| **Бэкенд** | NestJS · TypeScript · Clean Architecture (Domain → Application → Infrastructure → Presentation) |
| **Данные** | PostgreSQL · Prisma ORM · Redis (кэш, rate-limit, WS pub/sub, очереди) |
| **Хранилище** | S3-совместимое — MinIO сейчас, готово к Cloudflare R2 (через `StoragePort`) |
| **Реалтайм** | Socket.IO + JWT на хендшейке |
| **Безопасность** | Argon2id, JWT + ротация refresh, Helmet/HSTS/CSP, rate-limit, защита от brute-force, CAPTCHA (Turnstile), антивирус ClamAV |

---

## 📂 Структура репозитория

```
apps/
  api/    — API на NestJS (схема Prisma, модули, тесты)
  web/    — фронтенд Next.js (App Router, i18n, дизайн-система)
packages/
  shared-types/      — общие контракты (DTO и enum) для web и api
infra/nginx/         — обратный прокси и TLS
.github/workflows/   — пайплайны CI/CD
```

---

## 🚀 Быстрый старт (локально)

> Требуется **Docker**, **Node.js 20+** и **pnpm** (`npm i -g pnpm`).

```bash
# 1. переменные окружения
cp .env.example .env
echo "CLAMAV_ENABLED=false" >> .env   # антивирус не нужен для локального запуска
cp .env apps/api/.env                 # чтобы Prisma видела DATABASE_URL

# 2. инфраструктура (Postgres :5433, Redis :6380, MinIO, почта)
docker compose up -d postgres redis minio minio-init mailpit

# 3. зависимости и база данных
pnpm install
pnpm --filter @app/api exec prisma migrate dev --name init
pnpm --filter @app/api db:seed        # города + админ: admin@events.local / Admin12345!

# 4. запуск (фронт + бэкенд)
pnpm dev
```

| Сервис | Адрес |
|--------|-------|
| 🌐 Сайт | http://localhost:3000 |
| ⚙️ API | http://localhost:4000/api/v1 |
| 📧 Почта (Mailpit) | http://localhost:8025 |
| 🗄️ MinIO (консоль) | http://localhost:9001 |

> Запуск всего в Docker одной командой: `docker compose up -d --build`

---

## 🛠️ Команды

| Команда | Назначение |
|---------|-----------|
| `pnpm dev` | Фронт и бэкенд в режиме watch |
| `pnpm build` | Сборка всех пакетов |
| `pnpm lint` / `pnpm typecheck` | Линт / строгая проверка типов |
| `pnpm test` | Unit- и интеграционные тесты |
| `pnpm --filter @app/api test:e2e` | E2E-тесты API |

---

## 📖 Документация

- [`SECURITY.md`](./SECURITY.md) — как реализовано каждое требование безопасности
- [`DEPLOYMENT.md`](./DEPLOYMENT.md) — runbook для production (VPS + Docker, миграция на R2)
- [`apps/api/prisma/schema.prisma`](./apps/api/prisma/schema.prisma) — полная модель данных (16 моделей)

---

## 🔐 Модель приватности

| Тип | Видимость | Вступление | Точный адрес |
|-----|-----------|-----------|--------------|
| **Public** | всем | сразу | после вступления |
| **Request Access** | всем | по одобрению организатора | после одобрения |
| **Private** | только по ссылке-приглашению | по приглашению | после одобрения |

Точный адрес и геокоординаты выдаются **только организатору и одобренным участникам** — единая точка контроля в [`apps/api/src/modules/events/events.access.ts`](./apps/api/src/modules/events/events.access.ts).

---

<div align="center">
<sub>Сделано для иностранцев в России 🇷🇺</sub>
</div>

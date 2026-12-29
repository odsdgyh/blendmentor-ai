# BlendMentor AI

Персональный SaaS-сервис с искусственным интеллектом для пошагового изучения 3D-графики в Blender (сайт, кабинет ученика, AI-тьютор, квизы, проверка ДЗ, биллинг Dodo Payments Test Mode и админ-панель).

- **Live App (Vercel + Neon):** https://blendmentor-ai.vercel.app
- **GitHub Pages:** https://odsdgyh.github.io/blendmentor-ai/
- **Repository:** https://github.com/odsdgyh/blendmentor-ai

## Стек

- **Next.js 15 (App Router)**, TypeScript, Tailwind CSS v4
- **Three.js** — интерактивный 3D-вьюпорт Blender (Wireframe / Solid / Rendered) с управлением скроллом и курсором
- **Framer Motion** — параллакс, плавные scroll-reveal переходы с `prefers-reduced-motion`
- **PostgreSQL (Neon)** + **Prisma ORM**
- **Dodo Payments** (Test / Sandbox режим с HMAC-подписанными вебхуками `/api/webhooks/dodo`)
- **Vercel Cron** (`/api/cron/reset-limits` в `vercel.json`) + серверный Lazy Reset для полуночного сброса 20-минутного лимита на тарифе Free

## Быстрый старт

1. Скопируйте `.env.example` в `.env` и заполните `DATABASE_URL` (Neon Postgres) и `AUTH_SECRET`.
2. Примените схему и заполните базу:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
3. Запустите dev-сервер:
   ```bash
   npm run dev
   ```

## Демо-аккаунты (после `npm run db:seed`)

- **Администратор:** `admin@blendmentor.ai` / `admin1234` (`/admin`)
- **Free ученик:** `student@blendmentor.ai` / `demo1234` (`/app`)
- **Pro ученик:** `pro@blendmentor.ai` / `pro1234` (`/app`)

## Переменные окружения

См. [.env.example](.env.example):
- `DATABASE_URL` — строка подключения Neon PostgreSQL
- `AUTH_SECRET` — секрет для JWT-сессий
- `CRON_SECRET` — секрет для `/api/cron/reset-limits`
- `DODO_API_KEY`, `DODO_ENVIRONMENT`, `DODO_WEBHOOK_SECRET`, `DODO_PRO_PRODUCT_ID` — биллинг Dodo Payments
- `OPENAI_API_KEY` или `GEMINI_API_KEY` — опциональные ключи для AI-ответов и Vision-разбора (без ключей работает встроенный контекстный наставник Blender 4.3)

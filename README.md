# ClassroomCoder

Платформа для проведения уроков программирования. Создавайте задания, запускайте сессии и получайте решения учеников — всё в одном месте.

## Возможности

### Для учителя
- Создание и редактирование заданий с автопроверкой
- Запуск сессий с несколькими заданиями
- Матрица результатов: ученики × задания
- Массовое оценивание прямо в таблице
- Экспорт результатов в CSV
- Античит: отслеживание переключения вкладок и вставки кода
- Страница подозрительных действий с фильтрами
- Профиль с управлением паролем и статистикой

### Для ученика
- Вход по ссылке — без регистрации
- Monaco Editor с подсветкой Python
- Запуск кода прямо в браузере (Pyodide / WebAssembly)
- Автосохранение кода в localStorage
- Таймер с автоматической отправкой
- Предупреждение при закрытии вкладки с несохранённым кодом
- Индикатор потери соединения

## Стек

- **Frontend:** React + TypeScript + Vite + Tailwind
- **Backend:** Node.js + Express + TypeScript
- **Database:** SQLite + Prisma
- **Code Execution:** Pyodide (browser) + Piston API (fallback)
- **Editor:** Monaco Editor

## Быстрый старт

### 1. Клонирование

```bash
git clone https://github.com/agrum-vi/ProverkaZadanya.git
cd ProverkaZadanya
```

### 2. Backend

```bash
cd backend
npm install

# Создайте файл .env
cp .env.example .env

# Инициализация базы данных
npx prisma generate
npx prisma db push

# Запуск сервера (порт 4000)
npm run dev
```

### 3. Frontend

```bash
cd frontend
npm install

# Запуск dev-сервера (порт 5173)
npm run dev
```

### 4. Откройте браузер

Перейдите на `http://localhost:5173` и создайте аккаунт учителя.

## Структура проекта

```
├── backend/
│   ├── src/
│   │   ├── routes/        # API endpoints
│   │   ├── middleware/     # JWT auth
│   │   ├── services/       # Code executor
│   │   ├── server.ts       # Express app
│   │   └── prisma.ts       # Database client
│   └── prisma/
│       └── schema.prisma   # Database schema
├── frontend/
│   ├── src/
│   │   ├── pages/          # Все страницы
│   │   ├── components/     # UI компоненты
│   │   ├── hooks/          # Custom hooks (usePyodide)
│   │   ├── api/            # API клиент
│   │   ├── contexts/       # React contexts
│   │   └── types/          # TypeScript типы
│   └── vite.config.ts
└── README.md
```

## API Endpoints

### Auth
- `POST /api/auth/register` — регистрация учителя (однократно)
- `POST /api/auth/login` — вход
- `GET /api/auth/me` — данные учителя
- `PUT /api/auth/profile` — обновление имени
- `PUT /api/auth/password` — смена пароля
- `GET /api/auth/stats` — статистика учителя

### Assignments
- `GET /api/assignments` — все задания учителя
- `POST /api/assignments` — создать задание
- `GET /api/assignments/:id` — детали задания
- `PUT /api/assignments/:id` — редактировать
- `DELETE /api/assignments/:id` — удалить

### Sessions
- `POST /api/sessions` — создать сессию
- `GET /api/sessions` — все сессии учителя
- `GET /api/sessions/:slug` — публичная информация (для учеников)
- `GET /api/sessions/:id/results` — матрица результатов
- `PUT /api/sessions/:id/close` — завершить сессию

### Students
- `POST /api/students/join` — ученик входит в сессию
- `GET /api/students/me` — данные ученика

### Submissions
- `POST /api/submissions` — отправить решение
- `GET /api/submissions/assignment/:id` — все отправки по заданию
- `GET /api/submissions/session/:id` — все отправки по сессии
- `GET /api/submissions/:id` — детали отправки
- `PUT /api/submissions/:id/grade` — оценка

### Cheat Logs
- `POST /api/cheat-logs` — записать событие (tab switch / paste)
- `GET /api/cheat-logs/all` — все логи учителя
- `GET /api/cheat-logs/submission/:id` — логи конкретной отправки

### Code Execution
- `POST /api/execute` — выполнить Python код (Piston API fallback)

## Production

### Сборка frontend

```bash
cd frontend
npm run build
```

### Запуск backend в production

```bash
cd backend
npm run build
NODE_ENV=production node dist/server.js
```

## Лицензия

MIT

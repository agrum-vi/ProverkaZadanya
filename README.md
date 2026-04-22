# Platform for DZ - Платформа для домашних заданий

## Быстрый запуск (Docker)

```bash
# 1. Запуск всех сервисов
docker-compose up -d

# 2. Создание тестовых пользователей
docker-compose exec backend python create_test_user.py

# 3. Открыть в браузере
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

## Тестовые пользователи

| Роль | Email | Пароль |
|------|-------|--------|
| Учитель | teacher@test.com | teacher123 |
| Ученик | student@test.com | student123 |

## Локальная разработка (без Docker)

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Создать .env файл
cp ../.env.example .env

# Запуск
uvicorn app.main:application --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Создание тестовых пользователей (локально)

```bash
cd backend
python create_test_user.py
```

## Структура проекта

```
platformForDZ/
├── backend/           # FastAPI backend
│   ├── app/
│   │   ├── core/      # Конфигурация, БД, безопасность
│   │   ├── models/    # SQLAlchemy модели
│   │   ├── schemas/   # Pydantic схемы
│   │   ├── routers/   # API роуты
│   │   └── main.py    # Точка входа
│   └── requirements.txt
├── frontend/          # React + TypeScript frontend
│   └── src/
│       ├── components/
│       ├── pages/
│       └── store/
└── docker-compose.yml
```

## API Endpoints

- `POST /api/auth/register` - Регистрация
- `POST /api/auth/login` - Вход
- `GET /api/auth/me` - Текущий пользователь
- `GET /api/groups` - Список групп
- `POST /api/groups` - Создать группу
- `GET /api/assignments` - Список заданий
- `POST /api/assignments` - Создать задание
- `POST /api/assignments/{id}/start` - Начать выполнение
- `POST /api/submissions` - Создать/обновить работу
- `POST /api/submissions/{id}/submit` - Отправить работу
- `GET /api/submissions/my` - Мои работы (студент)
- `GET /api/submissions` - Все работы (учитель)
- `POST /api/submissions/{id}/grade` - Оценить работу
- `GET /api/analytics/dashboard` - Дашборд учителя
- `GET /api/analytics/class/{group_id}` - Аналитика группы
- `GET /api/analytics/student/{student_id}` - Аналитика ученика
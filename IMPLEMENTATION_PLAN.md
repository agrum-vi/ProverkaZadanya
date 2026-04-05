# 📋 План реализации: ClassroomCoder v2.0

## 📋 Резюме задачи

На основе обратной связи учителя информатики, необходимо реализовать 4 критических изменения:

| # | Проблема | Приоритет | Сложность |
|---|----------|-----------|-----------|
| 1 | Задания привязаны к классам — нельзя переиспользовать | 🔴 Критический | Средняя |
| 2 | Нет проверки кода до отправки | 🔴 Критический | Средняя |
| 3 | Одна сессия = одно задание | 🟡 Высокий | Высокая |
| 4 | Лендинг слишком минималистичный | 🟢 Средний | Низкая |

---

## 🏗 1. ИЗМЕНЕНИЯ СХЕМЫ БАЗЫ ДАННЫХ

### Текущая проблема
`Assignment` имеет обязательное поле `classId` — задание жёстко привязано к одному классу.

### Новая схема (Prisma)

```prisma
// === КЛЮЧЕВОЕ ИЗМЕНЕНИЕ: Assignment теперь НЕ зависит от Class ===

model Teacher {
  id            String   @id @default(uuid())
  email         String   @unique
  passwordHash  String
  name          String
  createdAt     DateTime @default(now())
  classes       Class[]
  assignments   Assignment[]  // ← НОВОЕ: задания принадлежат учителю
}

model Class {
  id          String      @id @default(uuid())
  name        String
  teacherId   String
  teacher     Teacher     @relation(fields: [teacherId], references: [id])
  // assignments Assignment[]  // ← УДАЛИТЬ: больше не привязаны к классу
  createdAt   DateTime    @default(now())
}

model Assignment {
  id            String       @id @default(uuid())
  title         String
  description   String
  starterCode   String?
  timeLimitMin  Int          // 0 = no limit
  teacherId     String       // ← НОВОЕ: задание принадлежит учителю
  teacher       Teacher      @relation(fields: [teacherId], references: [id])
  
  // ← НОВОЕ: ожидаемый вывод для проверки кода
  expectedOutput String?     // Что должен вывести правильный код
  testInput      String?     // Входные данные для теста (опционально)
  
  // classId     String      // ← УДАЛИТЬ
  // class       Class       // ← УДАЛИТЬ
  sessions      Session[]
  createdAt     DateTime    @default(now())
}

model Session {
  id            String         @id @default(uuid())
  slug          String         @unique
  // assignmentId String       // ← УДАЛИТЬ: теперь many-to-many
  // assignment   Assignment    // ← УДАЛИТЬ
  isActive      Boolean        @default(true)
  startsAt      DateTime       @default(now())
  endsAt        DateTime?
  students      StudentSession[]
  assignments   SessionAssignment[]  // ← НОВОЕ: связь с заданиями
  createdAt     DateTime       @default(now())
}

// ← НОВОЕ: таблица связи Session ↔ Assignment (many-to-many)
model SessionAssignment {
  id            String   @id @default(uuid())
  sessionId     String
  session       Session  @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  assignmentId  String
  assignment    Assignment @relation(fields: [assignmentId], references: [id])
  order         Int      @default(0)  // Порядок заданий в сессии
  
  @@unique([sessionId, assignmentId])  // Одно задание = один раз в сессии
  @@index([sessionId, order])
}

model StudentSession {
  id          String     @id @default(uuid())
  sessionId   String
  session     Session    @relation(fields: [sessionId], references: [id])
  studentName String
  token       String     @unique
  submissions Submission[]
  createdAt   DateTime   @default(now())
}

model Submission {
  id                String         @id @default(uuid())
  studentSessionId  String
  studentSession    StudentSession @relation(fields: [studentSessionId], references: [id])
  
  // ← НОВОЕ: к какому заданию относится эта отправка
  assignmentId      String?
  assignment        Assignment?    @relation(fields: [assignmentId], references: [id])
  
  code              String
  version           Int            @default(1)
  submittedAt       DateTime       @default(now())
  grade             String?
  teacherComment    String?
  cheatLogs         CheatLog[]
}

model CheatLog {
  id          String   @id @default(uuid())
  submissionId String
  submission  Submission @relation(fields: [submissionId], references: [id])
  eventType   String
  timestamp   DateTime @default(now())
  details     String?
}
```

### Миграция данных
Поскольку это школьный проект, проще всего:
1. Создать новую миграцию `prisma migrate dev --name decouple_assignments`
2. Для существующих данных: скопировать `class.teacherId` в `assignment.teacherId`
3. Удалить `classId` из Assignment
4. Создать `SessionAssignment` записи для существующих сессий

---

## 🔌 2. НОВЫЕ API ENDPOINTS

### 2.1. Assignments (независимые от классов)

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/api/assignments` | Все задания учителя |
| `POST` | `/api/assignments` | Создать задание (без classId!) |
| `PUT` | `/api/assignments/:id` | Обновить задание |
| `DELETE` | `/api/assignments/:id` | Удалить задание |
| `GET` | `/api/assignments/:id` | Детали одного задания |

**POST body:**
```json
{
  "title": "Функции и циклы",
  "description": "Напишите функцию...",
  "starterCode": "def calculate(n):\n    pass",
  "timeLimitMin": 15,
  "expectedOutput": "42\nHello",
  "testInput": "5"
}
```

### 2.2. Sessions (множественные задания)

| Метод | Путь | Описание |
|-------|------|----------|
| `POST` | `/api/sessions` | Создать сессию с НЕСКОЛЬКИМИ заданиями |
| `GET` | `/api/sessions/:slug` | Получить сессию + все задания |
| `PUT` | `/api/sessions/:id/close` | Закрыть сессию |
| `GET` | `/api/sessions` | Все сессии учителя |

**POST body (новое):**
```json
{
  "assignmentIds": ["uuid-1", "uuid-2", "uuid-3"]
}
```

### 2.3. Code Check (Pyodide validation)

| Метод | Путь | Описание |
|-------|------|----------|
| `POST` | `/api/assignments/:id/check` | Проверить код (опционально, если нужна серверная валидация) |

> ⚠️ **Решение:** Проверка кода будет на клиенте через Pyodide. Серверный endpoint не нужен для MVP.

### 2.4. Submissions (с assignmentId)

| Метод | Путь | Описание |
|-------|------|----------|
| `POST` | `/api/submissions` | Отправить код (теперь с assignmentId) |
| `GET` | `/api/submissions/session/:sessionId` | Все отправки по сессии |

---

## 🖥 3. ИЗМЕНЕНИЯ FRONTEND

### 3.1. Новые страницы

| Страница | Путь | Описание |
|----------|------|----------|
| `AssignmentsPage` | `/assignments` | Список всех заданий учителя |
| `CreateAssignmentPage` | `/assignments/new` | Создание нового задания |
| `EditAssignmentPage` | `/assignments/:id/edit` | Редактирование задания |
| `SessionCreatePage` | `/sessions/new` | Создание сессии: выбор класса + выбор нескольких заданий |
| `MultiAssignmentWorkspace` | `/workspace/:token` | Обновлённая рабочая область с табами заданий |

### 3.2. Изменённые страницы

| Страница | Изменения |
|----------|-----------|
| `DashboardPage` | Добавить секцию "Задания" рядом с "Классами". Быстрый доступ к последним заданиям. |
| `ClassDetailPage` | Убрать форму создания задания. Добавить кнопку "Начать сессию" → ведёт на SessionCreatePage с预选ным классом. |
| `AssignmentDetailPage` | Добавить поля "Ожидаемый вывод" и "Тестовые данные". Показать, в каких сессиях используется. |
| `WorkspacePage` | **Полная переработка:** табы заданий, панель прогресса, кнопка "Проверить" |
| `JoinSessionPage` | Показать список заданий в сессии. Студент видит: "В этой сессии 3 задания". |
| `LandingPage` | Полная переработка (см. раздел 6) |

### 3.3. Навигация (Navbar)

```
[Logo] | Панель | Классы | Задания | Сессии | [Профиль]
```

### 3.4. Компоненты

| Компонент | Описание |
|-----------|----------|
| `AssignmentTabs` | Табы/сайдбар для переключения между заданиями в сессии |
| `CodeChecker` | Обёртка над Pyodide: кнопка "Проверить" + консоль вывода |
| `SessionAssignmentSelector` | Чекбоксы для выбора заданий при создании сессии |
| `ProgressTracker` | Индикатор: "2 из 4 заданий выполнено" |
| `FeatureCard` | Карточка фичи для лендинга |
| `TestimonialCard` | Карточка отзыва для лендинга |
| `StatCounter` | Анимированный счётчик статистики для лендинга |

---

## 🐍 4. PYODIDE INTEGRATION PLAN

### Почему Pyodide?
- Работает полностью в браузере (WebAssembly)
- Не нужен сервер для выполнения кода
- Полноценный Python 3.x
- Поддержка `input()`, `print()`, стандартных библиотек

### Шаги интеграции

#### Шаг 1: Установка
```bash
cd frontend
npm install pyodide
```

#### Шаг 2: Создание хука `usePyodide`
```typescript
// frontend/src/hooks/usePyodide.ts
import { useState, useEffect, useCallback } from 'react';
import { loadPyodide, type PyodideInterface } from 'pyodide';

export function usePyodide() {
  const [pyodide, setPyodide] = useState<PyodideInterface | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadPyodide({
      indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/',
    }).then((py) => {
      if (mounted) {
        setPyodide(py);
        setIsLoading(false);
      }
    });
    return () => { mounted = false; };
  }, []);

  const runCode = useCallback(async (code: string, input?: string) => {
    if (!pyodide) return;
    setIsRunning(true);
    setOutput('');
    
    try {
      // Перехват stdout
      pyodide.runPython(`
        import sys
        from io import StringIO
        sys.stdout = StringIO()
      `);
      
      // Если есть input, подготовить stdin
      if (input) {
        pyodide.runPython(`
          import io
          sys.stdin = io.StringIO(${JSON.stringify(input)})
        `);
      }
      
      // Выполнить код
      await pyodide.runPythonAsync(code);
      
      // Получить вывод
      const stdout = pyodide.runPython('sys.stdout.getvalue()');
      setOutput(stdout);
    } catch (err: any) {
      setOutput(`❌ Ошибка: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  }, [pyodide]);

  const checkAgainstExpected = useCallback((expectedOutput: string) => {
    const normalizedActual = output.trim();
    const normalizedExpected = expectedOutput.trim();
    
    if (normalizedActual === normalizedExpected) {
      return { passed: true, message: '✅ Тест пройден!' };
    }
    return { 
      passed: false, 
      message: `❌ Ошибка!\nОжидалось:\n${normalizedExpected}\nПолучено:\n${normalizedActual}` 
    };
  }, [output]);

  return { pyodide, isLoading, output, isRunning, runCode, checkAgainstExpected };
}
```

#### Шаг 3: Компонент `CodeChecker`
```typescript
// frontend/src/components/CodeChecker.tsx
interface CodeCheckerProps {
  code: string;
  expectedOutput?: string;
  testInput?: string;
}

export default function CodeChecker({ code, expectedOutput, testInput }: CodeCheckerProps) {
  const { output, isRunning, runCode, checkAgainstExpected } = usePyodide();
  const [checkResult, setCheckResult] = useState<{passed: boolean, message: string} | null>(null);

  const handleRun = async () => {
    setCheckResult(null);
    await runCode(code, testInput);
  };

  const handleCheck = async () => {
    if (!expectedOutput) return;
    setCheckResult(null);
    await runCode(code, testInput);
    // После получения output, сравнить с expected
    setTimeout(() => {
      setCheckResult(checkAgainstExpected(expectedOutput));
    }, 100);
  };

  return (
    <div className="bg-surface-elevated border border-border-subtle rounded-lg">
      <div className="flex items-center gap-2 p-3 border-b border-border-subtle">
        <button onClick={handleRun} disabled={isRunning} className="btn-secondary text-sm">
          ▶ Запустить
        </button>
        {expectedOutput && (
          <button onClick={handleCheck} disabled={isRunning} className="btn-primary text-sm">
            ✓ Проверить
          </button>
        )}
        {isRunning && <Spinner />}
      </div>
      
      {checkResult && (
        <div className={`px-3 py-2 text-sm ${checkResult.passed ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
          {checkResult.message}
        </div>
      )}
      
      {output && (
        <pre className="p-3 font-mono text-sm text-text-secondary bg-black/30 overflow-auto max-h-48">
          {output}
        </pre>
      )}
    </div>
  );
}
```

#### Шаг 4: Интеграция в WorkspacePage
- Добавить `CodeChecker` под редактором кода
- Загружать `expectedOutput` и `testInput` из данных задания
- Кнопки: "▶ Запустить" и "✓ Проверить" рядом с "📨 Отправить"

### Ограничения Pyodide
| Ограничение | Решение |
|-------------|---------|
| Размер загрузки ~10MB | Кэшируется браузером, загружается один раз |
| Нет доступа к файловой системе | Для школьных задач не нужно |
| Не поддерживает все C-расширения | Для базового Python достаточно |
| `input()` работает только с предопределённым stdin | Teacher задаёт `testInput` |

---

## 🔄 5. РЕДИЗАЙН СЕССИЙ (Множественные задания)

### 5.1. Создание сессии (новый flow)

```
Teacher нажимает "Начать сессию"
    ↓
SessionCreatePage:
  1. Выбрать класс (dropdown) — опционально, для организации
  2. Выбрать задания (чекбоксы из списка всех заданий учителя)
     ☑ Функции и циклы
     ☑ Работа со строками
     ☐ Рекурсия
  3. Нажать "Создать сессию"
    ↓
Backend:
  - Создаёт Session
  - Создаёт SessionAssignment для каждого выбранного задания
  - Возвращает slug + URL
    ↓
URL копируется в буфер обмена
```

### 5.2. Workspace студента (с несколькими заданиями)

```
┌─────────────────────────────────────────────────────────────┐
│ [Logo] Задание 2 из 4  ⏱ 12:34  [✓ Проверить] [📨 Отправить] │
├──────────┬──────────────────────────────────────────────────┤
│          │                                                  │
│ 📋 Задания│              Редактор кода                      │
│          │                                                  │
│ ✓ 1. Функции│  def calculate(n):                           │
│   и циклы  │      return n * 2                              │
│ ▶ 2. Строки │                                                  │
│   (текущее)│                                                  │
│ ○ 3. Списки │                                                  │
│ ○ 4. Рекурсия│                                                  │
│          │                                                  │
│          ├──────────────────────────────────────────────────┤
│          │  ▶ Запустить   ✓ Проверить                       │
│          │  ┌────────────────────────────────────────────┐  │
│          │  │ 42                                         │  │
│          │  │ ✅ Тест пройден!                           │  │
│          │  └────────────────────────────────────────────┘  │
├──────────┴──────────────────────────────────────────────────┤
│ Прогресс: ██░░░░░░ 2/4 заданий выполнено                    │
└─────────────────────────────────────────────────────────────┘
```

### 5.3. Структура данных для студента

```typescript
interface SessionWithAssignments {
  session: {
    id: string;
    slug: string;
    isActive: boolean;
  };
  assignments: {
    id: string;
    title: string;
    description: string;
    starterCode: string | null;
    timeLimitMin: number;
    expectedOutput: string | null;
    testInput: string | null;
    order: number;
  }[];
  class: {
    id: string;
    name: string;
  };
}

interface StudentProgress {
  totalAssignments: number;
  completedAssignments: number;
  perAssignment: {
    assignmentId: string;
    submitted: boolean;
    lastSubmissionAt: string | null;
    version: number;
  }[];
}
```

### 5.4. API изменения для сессий

**GET `/api/sessions/:slug` — новый ответ:**
```json
{
  "session": { "id": "...", "slug": "...", "isActive": true },
  "assignments": [
    {
      "id": "uuid-1",
      "title": "Функции и циклы",
      "description": "...",
      "starterCode": "...",
      "timeLimitMin": 15,
      "expectedOutput": "42",
      "testInput": "21",
      "order": 0
    },
    {
      "id": "uuid-2",
      "title": "Строки",
      "description": "...",
      "starterCode": null,
      "timeLimitMin": 10,
      "expectedOutput": null,
      "testInput": null,
      "order": 1
    }
  ],
  "class": { "id": "...", "name": "10А" }
}
```

**POST `/api/submissions` — новый body:**
```json
{
  "code": "print('hello')",
  "assignmentId": "uuid-2"
}
```

---

## 🎨 6. ЛЕНДИНГ — НОВЫЙ WIREFRAME

### Структура страницы (сверху вниз):

```
┌──────────────────────────────────────────────────────────────┐
│  NAVBAR: [Logo] ClassroomCoder              [Войти] [Регистрация] │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ════════════ HERO SECTION (полная ширина) ════════════      │
│                                                              │
│  [Фон: анимированные частицы/орбы, сетка]                    │
│                                                              │
│  ┌─────────────────────────────────────────┐                 │
│  │  🏷  Бесплатно для преподавателей       │                 │
│  │                                         │                 │
│  │  ClassroomCoder                         │                 │
│  │  Программирование на уроке              │                 │
│  │  — без лишних сложностей               │                 │
│  │                                         │                 │
│  │  Ученикам не нужны аккаунты.            │                 │
│  │  Просто отправьте ссылку — и они        │                 │
│  │  пишут код прямо в браузере.            │                 │
│  │                                         │                 │
│  │  [Войти →]  [Регистрация]               │                 │
│  └─────────────────────────────────────────┘                 │
│                                                              │
│  [Плавающие сниппеты кода по бокам]                          │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ════════════ STATS BAR ════════════                         │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│  │  500+    │  │  2,000+  │  │  15,000+ │  │  99.9%   │     │
│  │ учителей  │  │ заданий  │  │ решений  │  │ uptime   │     │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘     │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ════════════ FEATURES GRID (3×2 или 4 карточки) ════════════│
│                                                              │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │  ⏱  Таймер      │  │  🛡  Античит    │                   │
│  │  Установите     │  │  Отслеживание   │                   │
│  │  время на       │  │  переключения   │                   │
│  │  задание        │  │  вкладок и      │                   │
│  │                 │  │  копирования    │                   │
│  └─────────────────┘  └─────────────────┘                   │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │  📝  Редактор   │  │  📊  Оценки     │                   │
│  │  Подсветка      │  │  Оценивайте     │                   │
│  │  синтаксиса,    │  │  работы и       │                   │
│  │  стартовый код  │  │  оставляйте     │                   │
│  │                 │  │  комментарии    │                   │
│  └─────────────────┘  └─────────────────┘                   │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ════════════ HOW IT WORKS (4 шага, визуально) ════════════  │
│                                                              │
│  ┌─────┐     ┌─────┐     ┌─────┐     ┌─────┐               │
│  │  1  │ ──→ │  2  │ ──→ │  3  │ ──→ │  4  │               │
│  │ 📝  │     │ ▶️  │     │ 💻  │     │ ⭐  │               │
│  │Создайте│   │Запустите│ │Ученики│   │Оцените│              │
│  │задание │   │сессию  │ │пишут  │   │работы │               │
│  └─────┘     └─────┘     └─────┘     └─────┘               │
│                                                              │
│  Каждый шаг — карточка с иконкой, заголовком, описанием      │
│  Соединены стрелками или линией                              │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ════════════ TESTIMONIALS / SOCIAL PROOF ════════════       │
│                                                              │
│  "Удобный инструмент для уроков информатики.                 │
│   Ученики сразу начинают писать код."                        │
│  — Мария Иванова, учитель информатики, школа №42             │
│                                                              │
│  [Можно добавить 2-3 отзыва]                                 │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ════════════ FINAL CTA ════════════                         │
│                                                              │
│  Готовы начать?                                              │
│  Создайте аккаунт за 30 секунд                              │
│  [Начать бесплатно →]                                        │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  FOOTER: © 2026 ClassroomCoder  |  GitHub  |  Контакты      │
└──────────────────────────────────────────────────────────────┘
```

### Ключевые изменения по сравнению с текущим:
1. **Полная ширина** — убрать `max-w-3xl`, использовать `max-w-7xl` для секций
2. **Больше секций** — Stats, Features, How It Works, Testimonials, Final CTA
3. **Визуальная иерархия** — каждая секция с чётким заголовком и фоном
4. **Анимации при скролле** — использовать Intersection Observer для появления элементов
5. **Сохранить** — тёмную тему, плавающие орбы, анимации

---

## 📅 7. ПОРЯДОК РЕАЛИЗАЦИИ (Приоритизация)

### Фаза 1: Фундамент (ДБ + API) — 2-3 дня
| # | Задача | Зависимости |
|---|--------|-------------|
| 1.1 | Обновить Prisma схему | — |
| 1.2 | Создать миграцию и перенести данные | 1.1 |
| 1.3 | Обновить `assignments.ts` — убрать classId, добавить teacherId | 1.2 |
| 1.4 | Обновить `sessions.ts` — поддержка множества заданий | 1.2 |
| 1.5 | Обновить `submissions.ts` — добавить assignmentId | 1.2 |
| 1.6 | Добавить `GET /api/assignments` (все задания учителя) | 1.3 |
| 1.7 | Обновить `students.ts` — вернуть все задания сессии | 1.4 |

### Фаза 2: Frontend — Задания и Сессии — 2-3 дня
| # | Задача | Зависимости |
|---|--------|-------------|
| 2.1 | Создать `AssignmentsPage` — список всех заданий | Фаза 1 |
| 2.2 | Создать `CreateAssignmentPage` — форма с expectedOutput | Фаза 1 |
| 2.3 | Создать `SessionCreatePage` — выбор нескольких заданий | Фаза 1 |
| 2.4 | Обновить `DashboardPage` — добавить секцию заданий | 2.1 |
| 2.5 | Обновить `Navbar` — добавить пункт "Задания" | — |
| 2.6 | Обновить `App.tsx` — новые роуты | 2.1-2.3 |
| 2.7 | Обновить `ClassDetailPage` — убрать создание заданий | 2.1 |
| 2.8 | Обновить API client — новые типы и функции | Фаза 1 |

### Фаза 3: Pyodide + Workspace — 2 дня
| # | Задача | Зависимости |
|---|--------|-------------|
| 3.1 | Установить Pyodide, создать `usePyodide` hook | — |
| 3.2 | Создать `CodeChecker` компонент | 3.1 |
| 3.3 | Создать `AssignmentTabs` компонент | — |
| 3.4 | Создать `ProgressTracker` компонент | — |
| 3.5 | Полная переработка `WorkspacePage` — табы + проверка | 3.2-3.4 |
| 3.6 | Обновить `JoinSessionPage` — показать список заданий | Фаза 1 |

### Фаза 4: Лендинг — 1 день
| # | Задача | Зависимости |
|---|--------|-------------|
| 4.1 | Создать компоненты: FeatureCard, StatCounter, TestimonialCard | — |
| 4.2 | Переработать `LandingPage` — новые секции | 4.1 |
| 4.3 | Добавить анимации при скролле | 4.2 |

### Фаза 5: Тестирование и полировка — 1 день
| # | Задача | Зависимости |
|---|--------|-------------|
| 5.1 | E2E тест: создать задание → создать сессию → студент решает | Все фазы |
| 5.2 | Проверить миграцию с существующими данными | Фаза 1 |
| 5.3 | Проверить Pyodide на разных задачах | Фаза 3 |
| 5.4 | UX review, переводы, адаптивность | Все фазы |

### Итого: ~8-10 рабочих дней

---

## 🎯 КРИТЕРИИ ПРИЁМКИ

### Issue 1: Независимые задания
- [ ] Задание создаётся без привязки к классу
- [ ] Задание отображается в отдельном разделе "Задания"
- [ ] При создании сессии можно выбрать любое задание
- [ ] Одно задание можно использовать в нескольких сессиях
- [ ] На Dashboard видны и классы, и задания

### Issue 2: Проверка кода
- [ ] В форме создания задания есть поле "Ожидаемый вывод"
- [ ] В рабочей области студента есть кнопка "Проверить"
- [ ] При нажатии "Проверить" код выполняется в браузере
- [ ] Студент видит результат: ✅ passed или ❌ failed
- [ ] Кнопка "Запустить" показывает вывод без сравнения
- [ ] Pyodide загружается один раз и кэшируется

### Issue 3: Множественные задания в сессии
- [ ] При создании сессии можно выбрать 2+ заданий
- [ ] Студент видит табы/сайдбар с заданиями
- [ ] Каждое задание имеет свой редактор кода
- [ ] Прогресс-бар показывает сколько заданий выполнено
- [ ] Учитель видит, какие задания выполнил каждый студент

### Issue 4: Лендинг
- [ ]至少有 5 секций: Hero, Stats, Features, How It Works, CTA
- [ ] Полная ширина, не узкая колонка
- [ ] Сохранена тёмная тема и анимации
- [ ] Адаптивный дизайн (mobile-first)
- [ ] Все тексты на русском

---

## ⚠️ РИСКИ И MITIGATION

| Риск | Вероятность | Влияние | Mitigation |
|------|-------------|---------|------------|
| Pyodide большой размер (10MB) | Высокая | Средняя | Lazy load, показать loading spinner, кэширование |
| Миграция сломает существующие данные | Средняя | Высокая | Бэкап dev.db перед миграцией, тестовая миграция |
| Pyodide не поддерживает какие-то Python фичи | Низкая | Средняя | Документировать ограничения, fallback на "ручную проверку" |
| Множественные задания усложняют UI | Средняя | Средняя | Progressive disclosure — сначала одно задание, табы появляются при 2+ |

---

## 📝 ЗАМЕТКИ

1. **Обратная совместимость:** При миграции существующие задания получат `teacherId` из `class.teacherId`. Существующие сессии получат одну `SessionAssignment` запись.

2. **Удаление заданий:** Если задание удаляется, нужно решить что делать с `SessionAssignment`. Варианты: CASCADE delete или soft delete. Для MVP — CASCADE.

3. **Pyodide CDN:** Использовать jsDelivr CDN для загрузки. Fallback: если не загрузилось, показать сообщение "Проверка кода недоступна, отправьте решение учителю".

4. **Таймер для множественных заданий:** Один общий таймер на всю сессию, не на каждое задание. Это проще и соответствует реальному уроку.

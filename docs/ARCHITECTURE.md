# Firebase Push Notification Service

## Описание проекта

Бекенд-сервис для отправки push-уведомлений через Firebase Cloud Messaging (FCM). Сервис предоставляет единый webhook-endpoint для приёма запросов на отправку notification-сообщений с поддержкой batching через `sendEachForMulticast`.

## Технический стек

- **Runtime**: Node.js
- **Framework**: Fastify
- **Validation**: TypeBox + @fastify/type-provider-typebox
- **Firebase**: firebase-admin (Node.js SDK)
- **Язык**: TypeScript

## Архитектура

```
src/
├── index.ts                 # Точка входа приложения
├── config/
│   └── env.ts               # Конфигурация переменных окружения
├── plugins/
│   ├── firebase.ts          # Инициализация Firebase Admin SDK
│   └── auth.ts              # Bearer token аутентификация
├── controllers/
│   └── webhook/
│       ├── index.ts         # Регистрация роутов
│       └── send.ts          # POST /webhook/send endpoint
├── schemas/
│   └── notification.ts      # TypeBox схемы для валидации
└── services/
    └── messaging.ts         # Сервис отправки уведомлений
```

## API Specification

### POST /webhook/send

Отправка push-уведомлений на множество устройств.

#### Аутентификация

Bearer token в заголовке `Authorization`:
```
Authorization: Bearer <WEBHOOK_AUTH_TOKEN>
```

#### Request Body

```typescript
{
  // Массив FCM device tokens (обязательно, 1-500 элементов)
  tokens: string[];
  
  // Содержимое уведомления (обязательно)
  notification: {
    title: string;      // Заголовок (обязательно)
    body: string;       // Текст (обязательно)
  };
  
  // Дополнительные данные (опционально)
  data?: Record<string, string>;
}
```

#### Response (200 OK)

Ответ возвращается напрямую от Firebase:

```typescript
{
  // Количество успешно отправленных
  successCount: number;
  
  // Количество неуспешных
  failureCount: number;
  
  // Детальный результат по каждому токену
  responses: Array<{
    success: boolean;
    messageId?: string;  // ID сообщения при успехе
    error?: {            // Ошибка при неуспехе
      code: string;
      message: string;
    };
  }>;
}
```

#### Коды ошибок

- `400` — Невалидный запрос (ошибка валидации)
- `401` — Неверный или отсутствующий Bearer token
- `500` — Внутренняя ошибка сервера / ошибка Firebase

## Переменные окружения

| Переменная | Описание | Обязательно |
|------------|----------|-------------|
| `PORT` | Порт сервера (по умолчанию 3000) | Нет |
| `HOST` | Хост сервера (по умолчанию 0.0.0.0) | Нет |
| `WEBHOOK_AUTH_TOKEN` | Статический Bearer token для аутентификации | Да |
| `GOOGLE_APPLICATION_CREDENTIALS` | Путь к JSON-файлу service account Firebase | Да |

## Endpoints

| Метод | Path | Описание |
|-------|------|----------|
| POST | `/webhook/send` | Отправка push-уведомлений |
| GET | `/health` | Health check endpoint |

## TypeBox Schemas

### NotificationPayloadSchema

```typescript
// Схема notification объекта
const NotificationPayloadSchema = Type.Object({
  title: Type.String({ minLength: 1 }),
  body: Type.String({ minLength: 1 })
});
```

### SendRequestSchema

```typescript
// Схема тела запроса
const SendRequestSchema = Type.Object({
  tokens: Type.Array(Type.String({ minLength: 1 }), {
    minItems: 1,
    maxItems: 500
  }),
  notification: NotificationPayloadSchema,
  data: Type.Optional(Type.Record(Type.String(), Type.String()))
});
```

### BatchResponseSchema

```typescript
// Схема ответа (соответствует Firebase BatchResponse)
const SendResponseItemSchema = Type.Object({
  success: Type.Boolean(),
  messageId: Type.Optional(Type.String()),
  error: Type.Optional(Type.Object({
    code: Type.String(),
    message: Type.String()
  }))
});

const BatchResponseSchema = Type.Object({
  successCount: Type.Number(),
  failureCount: Type.Number(),
  responses: Type.Array(SendResponseItemSchema)
});
```

## Аутентификация

Реализуется через Fastify hook `onRequest`:

```typescript
// Проверка Bearer token
fastify.addHook('onRequest', async (request, reply) => {
  const authHeader = request.headers.authorization;
  
  if (!authHeader?.startsWith('Bearer ')) {
    return reply.code(401).send({ error: 'Missing authorization header' });
  }
  
  const token = authHeader.slice(7);
  if (token !== process.env.WEBHOOK_AUTH_TOKEN) {
    return reply.code(401).send({ error: 'Invalid token' });
  }
});
```

## Firebase Integration

Инициализация Firebase Admin SDK:

```typescript
import { initializeApp, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

// Инициализация через GOOGLE_APPLICATION_CREDENTIALS
const app = initializeApp({
  credential: cert(process.env.GOOGLE_APPLICATION_CREDENTIALS!)
});

const messaging = getMessaging(app);
```

Отправка через `sendEachForMulticast`:

```typescript
// MulticastMessage структура
const message: MulticastMessage = {
  tokens: request.body.tokens,
  notification: {
    title: request.body.notification.title,
    body: request.body.notification.body
  },
  data: request.body.data
};

// Отправка и получение BatchResponse
const response: BatchResponse = await messaging.sendEachForMulticast(message);
```

## Этапы реализации

### Этап 1: Базовая настройка проекта
- Инициализация npm проекта с TypeScript
- Установка зависимостей (fastify, @fastify/type-provider-typebox, firebase-admin)
- Настройка tsconfig.json
- Создание структуры директорий

### Этап 2: Конфигурация и Firebase
- Реализация загрузки переменных окружения
- Инициализация Firebase Admin SDK
- Создание Fastify плагина для Firebase

### Этап 3: Схемы и валидация
- Определение TypeBox схем для request/response
- Настройка TypeBoxValidatorCompiler в Fastify

### Этап 4: Аутентификация
- Реализация плагина Bearer token аутентификации
- Применение к webhook роутам

### Этап 5: Webhook endpoint
- Реализация POST /webhook/send
- Интеграция с Firebase Messaging
- Маппинг ответа Firebase в response

### Этап 6: Health check и финализация
- Реализация GET /health endpoint
- Тестирование всех endpoints
- Документация README.md

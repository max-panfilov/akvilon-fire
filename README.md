# Akvilon Fire

Firebase Push Notification Service — бекенд для отправки push-уведомлений через Firebase Cloud Messaging.

## Стек

- Node.js + TypeScript
- Fastify
- TypeBox (валидация)
- Firebase Admin SDK

## Установка

```bash
npm install
```

## Конфигурация

Создайте `.env` файл или установите переменные окружения:

| Переменная | Описание | Обязательно |
|------------|----------|-------------|
| `PORT` | Порт сервера (по умолчанию 3000) | Нет |
| `HOST` | Хост сервера (по умолчанию 0.0.0.0) | Нет |
| `WEBHOOK_AUTH_TOKEN` | Bearer token для аутентификации | Да |
| `GOOGLE_APPLICATION_CREDENTIALS` | Путь к JSON файлу Firebase service account | Да |

## Запуск

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

## API

### GET /health

Health check endpoint.

**Response:**
```json
{ "status": "ok" }
```

### POST /webhook/send

Отправка push-уведомлений.

**Headers:**
```
Authorization: Bearer <WEBHOOK_AUTH_TOKEN>
Content-Type: application/json
```

**Request Body:**
```json
{
  "tokens": ["device_token_1", "device_token_2"],
  "notification": {
    "title": "Заголовок",
    "body": "Текст уведомления"
  },
  "data": {
    "key": "value"
  }
}
```

**Response (200):**
```json
{
  "successCount": 2,
  "failureCount": 0,
  "responses": [
    { "success": true, "messageId": "..." },
    { "success": true, "messageId": "..." }
  ]
}
```

## Скрипты

- `npm run dev` — запуск в режиме разработки с hot-reload
- `npm run build` — сборка TypeScript
- `npm start` — запуск собранного приложения
- `npm run typecheck` — проверка типов

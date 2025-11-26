# Технический дизайн сервиса отправки Push-уведомлений (Akvilon Fire)

## 1. Общее описание
Сервис представляет собой backend-приложение на Node.js, предназначенное для отправки push-уведомлений через Firebase Cloud Messaging (FCM). Сервис предоставляет единственный webhook-endpoint, защищенный Bearer-авторизацией, который принимает данные для уведомлений и использует официальный Firebase Admin SDK для их рассылки, поддерживая массовую отправку (batching).

## 2. Технологический стек
- **Runtime**: Node.js (LTS)
- **Framework**: Fastify
- **Validation**: TypeBox (@sinclair/typebox)
- **FCM SDK**: firebase-admin
- **Language**: TypeScript
- **Linter/Formatter**: ESLint, Prettier

## 3. Архитектура
Приложение будет спроектировано с учетом принципов Clean Architecture и SOLID, адаптированных под размер микросервиса.

### Структура проекта
```
src/
├── app.ts                # Точка входа, настройка Fastify
├── config/               # Конфигурация (переменные окружения)
├── controllers/          # Обработчики HTTP-запросов
├── services/             # Бизнес-логика (FirebaseService)
├── schemas/              # TypeBox схемы для валидации
├── plugins/              # Плагины Fastify (Auth, Swagger и т.д.)
└── utils/                # Вспомогательные функции
```

## 4. API Интерфейс

### POST /send-notification

**Авторизация**: `Authorization: Bearer <TOKEN>`

**Тело запроса (JSON)**:
Схема валидируется через TypeBox.
```json
{
  "tokens": ["token1", "token2", ...], // Массив FCM токенов устройств (до 500 за раз согласно лимитам FCM)
  "notification": {
    "title": "Заголовок",
    "body": "Текст уведомления",
    "imageUrl": "https://example.com/image.png" // Опционально
  },
  "data": { // Опциональные данные
    "key": "value"
  }
}
```

**Ответ (JSON)**:
Возвращает сырой ответ от метода `sendEachForMulticast`.
```json
{
  "successCount": 1,
  "failureCount": 0,
  "responses": [
    {
      "success": true,
      "messageId": "projects/..."
    }
    // ...
  ]
}
```

## 5. Компоненты системы

### 5.1. Модуль конфигурации
Загрузка и валидация переменных окружения.
- `PORT` - порт сервера
- `AUTH_TOKEN` - токен для Bearer авторизации
- `FIREBASE_SERVICE_ACCOUNT_PATH` - путь к файлу сервисного аккаунта или JSON-строка
- `FIREBASE_PROJECT_ID` - ID проекта (если требуется явно)

### 5.2. Firebase Service
Сервис-обертка над `firebase-admin`.
- Инициализация приложения Firebase (Singleton).
- Метод `sendMulticast(tokens, notification, data)`:
  - Использует `admin.messaging().sendEachForMulticast()`.
  - Обрабатывает ошибки соединения/SDK.

### 5.3. Auth Plugin
Fastify плагин/хук для проверки заголовка `Authorization`. Сравнивает полученный токен с `AUTH_TOKEN` из конфигурации.

## 6. План реализации

### Этап 1: Инициализация проекта и базовая настройка
- Настройка `package.json`, TypeScript, ESLint, Prettier.
- Настройка Fastify сервера.
- Настройка модуля конфигурации (dotenv).
- **Результат**: Запускаемый HTTP-сервер, отвечающий на healthcheck.

### Этап 2: Интеграция Firebase Admin SDK
- Реализация подключения к Firebase.
- Создание `FirebaseService` с методом отправки.
- **Результат**: Сервис, умеющий подключаться к FCM и готовый к отправке сообщений.

### Этап 3: Реализация API Endpoint и Валидации
- Создание TypeBox схем для Request/Response.
- Реализация контроллера `POST /send-notification`.
- Подключение `FirebaseService` в контроллер.
- **Результат**: Рабочий endpoint (без авторизации), принимающий запросы, валидирующий их и вызывающий Firebase.

### Этап 4: Авторизация и финальная сборка
- Реализация Bearer Auth middleware.
- Обработка ошибок и логирование.
- Документация API (можно подключить fastify-swagger, но для одного endpoint не обязательно, если есть этот документ).
- **Результат**: Полностью защищенный и готовый к использованию сервис.

## 7. Вопросы для уточнения
1. **Хранение кредов Firebase**: Предполагается ли монтирование JSON-файла ключа в контейнер/сервер, или передача содержимого через переменную окружения (BASE64)?
2. **Лимиты**: `sendEachForMulticast` поддерживает до 500 токенов за раз. Нужно ли на стороне нашего сервиса делать разбивку на чанки, если придет > 500 токенов, или клиент API сам будет за этим следить? (Пока предполагаем, что клиент следит, или вернем ошибку валидации).
3. **Логирование**: Нужен ли специфический формат логов (JSON, pino)?

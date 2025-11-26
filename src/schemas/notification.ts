// TypeBox схемы для валидации push notification запросов и ответов
import { Type, Static } from '@sinclair/typebox';

// Схема notification payload (title + body)
export const NotificationPayloadSchema = Type.Object({
  title: Type.String({ minLength: 1 }),
  body: Type.String({ minLength: 1 }),
});

// Тип для notification payload
export type NotificationPayload = Static<typeof NotificationPayloadSchema>;

// Схема запроса на отправку push уведомлений
export const SendRequestSchema = Type.Object({
  // Массив FCM device tokens (1-500 элементов, лимит Firebase)
  tokens: Type.Array(Type.String({ minLength: 1 }), {
    minItems: 1,
    maxItems: 500,
  }),
  // Содержимое notification
  notification: NotificationPayloadSchema,
  // Дополнительные данные (опционально)
  data: Type.Optional(Type.Record(Type.String(), Type.String())),
});

// Тип запроса
export type SendRequest = Static<typeof SendRequestSchema>;

// Схема элемента ответа (результат отправки на один токен)
export const SendResponseItemSchema = Type.Object({
  success: Type.Boolean(),
  messageId: Type.Optional(Type.String()),
  error: Type.Optional(
    Type.Object({
      code: Type.String(),
      message: Type.String(),
    })
  ),
});

// Тип элемента ответа
export type SendResponseItem = Static<typeof SendResponseItemSchema>;

// Схема BatchResponse от Firebase
export const BatchResponseSchema = Type.Object({
  successCount: Type.Number(),
  failureCount: Type.Number(),
  responses: Type.Array(SendResponseItemSchema),
});

// Тип BatchResponse
export type BatchResponse = Static<typeof BatchResponseSchema>;

// Схема ошибки API
export const ErrorResponseSchema = Type.Object({
  error: Type.String(),
});

// Тип ошибки
export type ErrorResponse = Static<typeof ErrorResponseSchema>;

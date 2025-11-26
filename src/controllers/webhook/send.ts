// Контроллер для POST /webhook/send endpoint
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { SendRequestSchema, BatchResponseSchema, ErrorResponseSchema, SendRequest } from '../../schemas/notification.js';
import { MessagingService } from '../../services/messaging.js';

// Регистрация роута /webhook/send
export async function sendController(fastify: FastifyInstance): Promise<void> {
  // Получаем типизированный инстанс
  const server = fastify.withTypeProvider<TypeBoxTypeProvider>();

  // Создаём экземпляр сервиса с Firebase Messaging
  const messagingService = new MessagingService(fastify.firebase.messaging);

  // POST /webhook/send - отправка push уведомлений
  server.post<{ Body: SendRequest }>(
    '/send',
    {
      // Применяем аутентификацию к этому роуту
      onRequest: [fastify.authenticate],
      schema: {
        // Валидация тела запроса
        body: SendRequestSchema,
        // Документация ответов
        response: {
          200: BatchResponseSchema,
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          500: ErrorResponseSchema,
        },
      },
    },
    async (request: FastifyRequest<{ Body: SendRequest }>, reply: FastifyReply) => {
      try {
        // Отправка уведомлений через сервис
        const result = await messagingService.sendMulticast(request.body);

        // Возврат результата от Firebase
        return reply.code(200).send(result);
      } catch (error) {
        // Логирование ошибки
        request.log.error(error, 'Failed to send push notifications');

        // Возврат ошибки
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return reply.code(500).send({ error: errorMessage });
      }
    }
  );
}

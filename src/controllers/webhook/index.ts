// Регистрация всех webhook роутов
import { FastifyInstance } from 'fastify';
import { sendController } from './send.js';

// Регистрация webhook контроллеров с префиксом /webhook
export async function webhookController(fastify: FastifyInstance): Promise<void> {
  // Регистрация send endpoint
  await fastify.register(sendController);
}

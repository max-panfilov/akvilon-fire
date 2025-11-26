// Fastify плагин для Bearer token аутентификации
import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { config } from '../config/env.js';

// Плагин аутентификации через Bearer token
async function authPlugin(fastify: FastifyInstance): Promise<void> {
  // Декорируем fastify методом проверки авторизации
  fastify.decorate(
    'authenticate',
    async function (request: FastifyRequest, reply: FastifyReply) {
      const authHeader = request.headers.authorization;

      // Проверка наличия заголовка Authorization
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return reply.code(401).send({ error: 'Missing or invalid authorization header' });
      }

      // Извлечение токена
      const token = authHeader.slice(7);

      // Сравнение с токеном из конфигурации
      if (token !== config.webhookAuthToken) {
        return reply.code(401).send({ error: 'Invalid token' });
      }
    }
  );
}

// Расширение типов Fastify для метода authenticate
declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

// Экспорт плагина
export default fp(authPlugin, {
  name: 'auth',
});

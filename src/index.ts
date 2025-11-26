// Точка входа Firebase Push Notification Service
import Fastify from 'fastify';
import { TypeBoxTypeProvider, TypeBoxValidatorCompiler } from '@fastify/type-provider-typebox';
import { config } from './config/env.js';
import firebasePlugin from './plugins/firebase.js';
import authPlugin from './plugins/auth.js';
import { webhookController } from './controllers/webhook/index.js';

// Создание и настройка Fastify сервера
async function buildServer() {
  // Инициализация Fastify с логированием и TypeBox
  const fastify = Fastify({
    logger: true,
  })
    .setValidatorCompiler(TypeBoxValidatorCompiler)
    .withTypeProvider<TypeBoxTypeProvider>();

  // Регистрация плагинов
  await fastify.register(firebasePlugin);
  await fastify.register(authPlugin);

  // Health check endpoint (без аутентификации)
  fastify.get('/health', async () => {
    return { status: 'ok' };
  });

  // Регистрация webhook контроллеров с префиксом
  await fastify.register(webhookController, { prefix: '/webhook' });

  return fastify;
}

// Запуск сервера
async function start() {
  try {
    const server = await buildServer();

    // Запуск прослушивания
    await server.listen({
      port: config.port,
      host: config.host,
    });

    console.log(`Server listening on ${config.host}:${config.port}`);
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Запуск
start();

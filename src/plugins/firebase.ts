// Fastify плагин для инициализации Firebase Admin SDK
import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { initializeApp, cert, App } from 'firebase-admin/app';
import { getMessaging, Messaging } from 'firebase-admin/messaging';
import { config } from '../config/env.js';

// Расширение типов Fastify для добавления firebase
declare module 'fastify' {
  interface FastifyInstance {
    firebase: {
      app: App;
      messaging: Messaging;
    };
  }
}

// Плагин инициализации Firebase
async function firebasePlugin(fastify: FastifyInstance): Promise<void> {
  // Инициализация Firebase Admin SDK с credentials из файла
  const app = initializeApp({
    credential: cert(config.firebaseCredentialsPath),
  });

  // Получение экземпляра Messaging
  const messaging = getMessaging(app);

  // Декорирование fastify instance объектом firebase
  fastify.decorate('firebase', {
    app,
    messaging,
  });

  fastify.log.info('Firebase Admin SDK initialized');
}

// Экспорт плагина с fastify-plugin для корректной инкапсуляции
export default fp(firebasePlugin, {
  name: 'firebase',
});

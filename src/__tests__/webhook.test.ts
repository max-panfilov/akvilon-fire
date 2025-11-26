// Интеграционные тесты для webhook endpoint
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import Fastify, { FastifyInstance } from 'fastify';
import { TypeBoxTypeProvider, TypeBoxValidatorCompiler } from '@fastify/type-provider-typebox';
import fp from 'fastify-plugin';
import authPlugin from '../plugins/auth.js';
import { webhookController } from '../controllers/webhook/index.js';

// Мок конфигурации
vi.mock('../config/env.js', () => ({
  config: {
    port: 3000,
    host: '0.0.0.0',
    webhookAuthToken: 'test-secret-token',
    firebaseCredentialsPath: '/fake/path',
  },
}));

// Мок Firebase Messaging для тестов
const mockSendEachForMulticast = vi.fn();

// Фейковый Firebase плагин для тестов
const fakeFirebasePlugin = fp(async (fastify: FastifyInstance) => {
  // Используем type assertion для тестового мока
  fastify.decorate('firebase', {
    app: {} as any,
    messaging: {
      sendEachForMulticast: mockSendEachForMulticast,
    } as any,
  });
}, { name: 'firebase' });

// Создание тестового сервера
async function buildTestServer(): Promise<FastifyInstance> {
  const fastify = Fastify()
    .setValidatorCompiler(TypeBoxValidatorCompiler)
    .withTypeProvider<TypeBoxTypeProvider>();

  await fastify.register(fakeFirebasePlugin);
  await fastify.register(authPlugin);
  await fastify.register(webhookController, { prefix: '/webhook' });

  return fastify;
}

describe('POST /webhook/send', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await buildTestServer();
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  it('должен возвращать 401 без Authorization header', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/webhook/send',
      payload: {
        tokens: ['token1'],
        notification: { title: 'Test', body: 'Body' },
      },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Missing or invalid authorization header' });
  });

  it('должен возвращать 401 с неверным токеном', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/webhook/send',
      headers: {
        authorization: 'Bearer wrong-token',
      },
      payload: {
        tokens: ['token1'],
        notification: { title: 'Test', body: 'Body' },
      },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Invalid token' });
  });

  it('должен возвращать 400 при невалидном body', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/webhook/send',
      headers: {
        authorization: 'Bearer test-secret-token',
      },
      payload: {
        tokens: [], // пустой массив - невалидно
        notification: { title: 'Test', body: 'Body' },
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('должен возвращать 400 без notification', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/webhook/send',
      headers: {
        authorization: 'Bearer test-secret-token',
      },
      payload: {
        tokens: ['token1'],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('должен успешно отправлять уведомления', async () => {
    // Настройка мока Firebase
    mockSendEachForMulticast.mockResolvedValue({
      successCount: 2,
      failureCount: 0,
      responses: [
        { success: true, messageId: 'msg1' },
        { success: true, messageId: 'msg2' },
      ],
    });

    const response = await server.inject({
      method: 'POST',
      url: '/webhook/send',
      headers: {
        authorization: 'Bearer test-secret-token',
        'content-type': 'application/json',
      },
      payload: {
        tokens: ['token1', 'token2'],
        notification: {
          title: 'Test Title',
          body: 'Test Body',
        },
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      successCount: 2,
      failureCount: 0,
      responses: [
        { success: true, messageId: 'msg1' },
        { success: true, messageId: 'msg2' },
      ],
    });
  });

  it('должен передавать data в Firebase', async () => {
    mockSendEachForMulticast.mockResolvedValue({
      successCount: 1,
      failureCount: 0,
      responses: [{ success: true, messageId: 'msg1' }],
    });

    await server.inject({
      method: 'POST',
      url: '/webhook/send',
      headers: {
        authorization: 'Bearer test-secret-token',
        'content-type': 'application/json',
      },
      payload: {
        tokens: ['token1'],
        notification: {
          title: 'Test',
          body: 'Body',
        },
        data: {
          customKey: 'customValue',
        },
      },
    });

    // Проверка что data передан в Firebase
    expect(mockSendEachForMulticast).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { customKey: 'customValue' },
      })
    );
  });

  it('должен возвращать 500 при ошибке Firebase', async () => {
    mockSendEachForMulticast.mockRejectedValue(new Error('Firebase error'));

    const response = await server.inject({
      method: 'POST',
      url: '/webhook/send',
      headers: {
        authorization: 'Bearer test-secret-token',
        'content-type': 'application/json',
      },
      payload: {
        tokens: ['token1'],
        notification: {
          title: 'Test',
          body: 'Body',
        },
      },
    });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ error: 'Firebase error' });
  });
});

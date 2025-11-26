// Unit-тесты для TypeBox схем валидации
import { describe, it, expect } from 'vitest';
import { Value } from '@sinclair/typebox/value';
import {
  SendRequestSchema,
  BatchResponseSchema,
  NotificationPayloadSchema,
} from '../schemas/notification.js';

describe('NotificationPayloadSchema', () => {
  it('должна проходить валидацию с корректными данными', () => {
    const payload = {
      title: 'Test Title',
      body: 'Test Body',
    };
    expect(Value.Check(NotificationPayloadSchema, payload)).toBe(true);
  });

  it('должна отклонять пустой title', () => {
    const payload = {
      title: '',
      body: 'Test Body',
    };
    expect(Value.Check(NotificationPayloadSchema, payload)).toBe(false);
  });

  it('должна отклонять пустой body', () => {
    const payload = {
      title: 'Test Title',
      body: '',
    };
    expect(Value.Check(NotificationPayloadSchema, payload)).toBe(false);
  });

  it('должна отклонять отсутствующие поля', () => {
    const payload = { title: 'Test' };
    expect(Value.Check(NotificationPayloadSchema, payload)).toBe(false);
  });
});

describe('SendRequestSchema', () => {
  it('должна проходить валидацию с минимальными данными', () => {
    const request = {
      tokens: ['token1'],
      notification: {
        title: 'Test',
        body: 'Body',
      },
    };
    expect(Value.Check(SendRequestSchema, request)).toBe(true);
  });

  it('должна проходить валидацию с data payload', () => {
    const request = {
      tokens: ['token1', 'token2'],
      notification: {
        title: 'Test',
        body: 'Body',
      },
      data: {
        key1: 'value1',
        key2: 'value2',
      },
    };
    expect(Value.Check(SendRequestSchema, request)).toBe(true);
  });

  it('должна отклонять пустой массив tokens', () => {
    const request = {
      tokens: [],
      notification: {
        title: 'Test',
        body: 'Body',
      },
    };
    expect(Value.Check(SendRequestSchema, request)).toBe(false);
  });

  it('должна отклонять более 500 токенов', () => {
    const tokens = Array.from({ length: 501 }, (_, i) => `token${i}`);
    const request = {
      tokens,
      notification: {
        title: 'Test',
        body: 'Body',
      },
    };
    expect(Value.Check(SendRequestSchema, request)).toBe(false);
  });

  it('должна принимать ровно 500 токенов', () => {
    const tokens = Array.from({ length: 500 }, (_, i) => `token${i}`);
    const request = {
      tokens,
      notification: {
        title: 'Test',
        body: 'Body',
      },
    };
    expect(Value.Check(SendRequestSchema, request)).toBe(true);
  });

  it('должна отклонять пустые строки в tokens', () => {
    const request = {
      tokens: ['valid', ''],
      notification: {
        title: 'Test',
        body: 'Body',
      },
    };
    expect(Value.Check(SendRequestSchema, request)).toBe(false);
  });
});

describe('BatchResponseSchema', () => {
  it('должна проходить валидацию корректного ответа', () => {
    const response = {
      successCount: 2,
      failureCount: 0,
      responses: [
        { success: true, messageId: 'msg1' },
        { success: true, messageId: 'msg2' },
      ],
    };
    expect(Value.Check(BatchResponseSchema, response)).toBe(true);
  });

  it('должна проходить валидацию ответа с ошибками', () => {
    const response = {
      successCount: 1,
      failureCount: 1,
      responses: [
        { success: true, messageId: 'msg1' },
        {
          success: false,
          error: {
            code: 'messaging/invalid-token',
            message: 'Invalid registration token',
          },
        },
      ],
    };
    expect(Value.Check(BatchResponseSchema, response)).toBe(true);
  });

  it('должна проходить валидацию пустого массива responses', () => {
    const response = {
      successCount: 0,
      failureCount: 0,
      responses: [],
    };
    expect(Value.Check(BatchResponseSchema, response)).toBe(true);
  });
});

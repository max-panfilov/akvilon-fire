// Unit-тесты для MessagingService
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MessagingService } from '../services/messaging.js';
import type { Messaging, BatchResponse as FirebaseBatchResponse } from 'firebase-admin/messaging';

// Мок Firebase Messaging
const createMockMessaging = () => ({
  sendEachForMulticast: vi.fn(),
});

describe('MessagingService', () => {
  let mockMessaging: ReturnType<typeof createMockMessaging>;
  let service: MessagingService;

  beforeEach(() => {
    mockMessaging = createMockMessaging();
    service = new MessagingService(mockMessaging as unknown as Messaging);
  });

  describe('sendMulticast', () => {
    it('должен корректно отправлять notification без data', async () => {
      // Мок успешного ответа Firebase
      const firebaseResponse: FirebaseBatchResponse = {
        successCount: 2,
        failureCount: 0,
        responses: [
          { success: true, messageId: 'msg1' },
          { success: true, messageId: 'msg2' },
        ],
      };
      mockMessaging.sendEachForMulticast.mockResolvedValue(firebaseResponse);

      const request = {
        tokens: ['token1', 'token2'],
        notification: {
          title: 'Test Title',
          body: 'Test Body',
        },
      };

      const result = await service.sendMulticast(request);

      // Проверка вызова Firebase с правильными параметрами
      expect(mockMessaging.sendEachForMulticast).toHaveBeenCalledWith({
        tokens: ['token1', 'token2'],
        notification: {
          title: 'Test Title',
          body: 'Test Body',
        },
      });

      // Проверка маппинга ответа
      expect(result).toEqual({
        successCount: 2,
        failureCount: 0,
        responses: [
          { success: true, messageId: 'msg1' },
          { success: true, messageId: 'msg2' },
        ],
      });
    });

    it('должен корректно отправлять notification с data', async () => {
      const firebaseResponse: FirebaseBatchResponse = {
        successCount: 1,
        failureCount: 0,
        responses: [{ success: true, messageId: 'msg1' }],
      };
      mockMessaging.sendEachForMulticast.mockResolvedValue(firebaseResponse);

      const request = {
        tokens: ['token1'],
        notification: {
          title: 'Test',
          body: 'Body',
        },
        data: {
          key: 'value',
        },
      };

      await service.sendMulticast(request);

      // Проверка что data передаётся в Firebase
      expect(mockMessaging.sendEachForMulticast).toHaveBeenCalledWith({
        tokens: ['token1'],
        notification: {
          title: 'Test',
          body: 'Body',
        },
        data: {
          key: 'value',
        },
      });
    });

    it('должен корректно маппить ошибки из Firebase', async () => {
      const firebaseResponse: FirebaseBatchResponse = {
        successCount: 1,
        failureCount: 1,
        responses: [
          { success: true, messageId: 'msg1' },
          {
            success: false,
            error: {
              code: 'messaging/invalid-token',
              message: 'The registration token is invalid',
              toJSON: () => ({}),
            } as any,
          },
        ],
      };
      mockMessaging.sendEachForMulticast.mockResolvedValue(firebaseResponse);

      const request = {
        tokens: ['valid-token', 'invalid-token'],
        notification: {
          title: 'Test',
          body: 'Body',
        },
      };

      const result = await service.sendMulticast(request);

      expect(result.successCount).toBe(1);
      expect(result.failureCount).toBe(1);
      expect(result.responses[0]).toEqual({
        success: true,
        messageId: 'msg1',
      });
      expect(result.responses[1]).toEqual({
        success: false,
        error: {
          code: 'messaging/invalid-token',
          message: 'The registration token is invalid',
        },
      });
    });

    it('должен пробрасывать ошибки Firebase', async () => {
      const error = new Error('Firebase connection error');
      mockMessaging.sendEachForMulticast.mockRejectedValue(error);

      const request = {
        tokens: ['token1'],
        notification: {
          title: 'Test',
          body: 'Body',
        },
      };

      await expect(service.sendMulticast(request)).rejects.toThrow('Firebase connection error');
    });
  });
});

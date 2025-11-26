// Сервис отправки push уведомлений через Firebase Cloud Messaging
import { Messaging, MulticastMessage, BatchResponse as FirebaseBatchResponse } from 'firebase-admin/messaging';
import { SendRequest, BatchResponse, SendResponseItem } from '../schemas/notification.js';

// Класс сервиса для работы с Firebase Messaging
export class MessagingService {
  // Инстанс Firebase Messaging
  private messaging: Messaging;

  constructor(messaging: Messaging) {
    this.messaging = messaging;
  }

  // Отправка multicast сообщения на несколько устройств
  async sendMulticast(request: SendRequest): Promise<BatchResponse> {
    // Формирование MulticastMessage для Firebase
    const message: MulticastMessage = {
      tokens: request.tokens,
      notification: {
        title: request.notification.title,
        body: request.notification.body,
      },
      // Добавляем data только если он присутствует
      ...(request.data && { data: request.data }),
    };

    // Отправка через Firebase sendEachForMulticast
    const firebaseResponse: FirebaseBatchResponse = await this.messaging.sendEachForMulticast(message);

    // Маппинг ответа Firebase в наш формат
    return this.mapFirebaseResponse(firebaseResponse);
  }

  // Преобразование Firebase BatchResponse в наш формат
  private mapFirebaseResponse(response: FirebaseBatchResponse): BatchResponse {
    const mappedResponses: SendResponseItem[] = response.responses.map((sendResponse) => {
      // Базовый объект ответа
      const item: SendResponseItem = {
        success: sendResponse.success,
      };

      // Добавляем messageId при успешной отправке
      if (sendResponse.success && sendResponse.messageId) {
        item.messageId = sendResponse.messageId;
      }

      // Добавляем error при неуспешной отправке
      if (!sendResponse.success && sendResponse.error) {
        item.error = {
          code: sendResponse.error.code,
          message: sendResponse.error.message,
        };
      }

      return item;
    });

    return {
      successCount: response.successCount,
      failureCount: response.failureCount,
      responses: mappedResponses,
    };
  }
}

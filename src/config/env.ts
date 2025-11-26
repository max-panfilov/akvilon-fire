// Конфигурация переменных окружения для сервиса

// Интерфейс конфигурации приложения
export interface AppConfig {
  port: number;
  host: string;
  webhookAuthToken: string;
  firebaseCredentialsPath: string;
}

// Загрузка и валидация переменных окружения
function loadConfig(): AppConfig {
  const webhookAuthToken = process.env.WEBHOOK_AUTH_TOKEN;
  const firebaseCredentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

  // Проверка обязательных переменных
  if (!webhookAuthToken) {
    throw new Error('WEBHOOK_AUTH_TOKEN environment variable is required');
  }

  if (!firebaseCredentialsPath) {
    throw new Error('GOOGLE_APPLICATION_CREDENTIALS environment variable is required');
  }

  return {
    port: parseInt(process.env.PORT || '3000', 10),
    host: process.env.HOST || '0.0.0.0',
    webhookAuthToken,
    firebaseCredentialsPath,
  };
}

// Экспорт конфигурации (singleton)
export const config = loadConfig();

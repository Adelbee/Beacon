import { Logger } from '@nestjs/common';
import {
  IConnector,
  ConnectorConfig,
  AuthConfig,
  SyncResult,
  NormalizedMetric,
} from './connector.interface';

export abstract class BaseConnector implements IConnector {
  protected logger = new Logger(this.constructor.name);
  protected config!: ConnectorConfig;
  protected maxRetries: number = 3;
  protected retryDelayMs: number = 1000;
  protected timeoutMs: number = 30000;

  abstract getSupportedMetrics(): string[];

  abstract fetchMetrics(startDate: Date, endDate: Date): Promise<NormalizedMetric[]>;

  async init(config: ConnectorConfig): Promise<void> {
    const validation = await this.validateConfig(config);
    if (!validation.valid) {
      throw new Error(`Invalid connector config: ${validation.errors?.join(', ')}`);
    }

    this.config = config;
    this.maxRetries = config.syncConfig?.maxRetries ?? this.maxRetries;
    this.retryDelayMs = config.syncConfig?.retryDelayMs ?? this.retryDelayMs;
    this.timeoutMs = config.syncConfig?.timeoutMs ?? this.timeoutMs;

    this.logger.debug(`Connector ${this.config.name} initialized`);
  }

  async authenticate(): Promise<void> {
    this.logger.debug(`Authenticating connector ${this.config.name}`);
    // Override in subclasses for specific auth logic
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.authenticate();
      return true;
    } catch (error) {
      this.logger.error(`Health check failed: ${error}`);
      return false;
    }
  }

  async validateConfig(config: ConnectorConfig): Promise<{ valid: boolean; errors?: string[] }> {
    const errors: string[] = [];

    if (!config.name) errors.push('name is required');
    if (!config.type) errors.push('type is required');
    if (!config.authConfig) errors.push('authConfig is required');

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  protected async retryWithExponentialBackoff<T>(
    fn: () => Promise<T>,
    attempt: number = 0,
  ): Promise<T> {
    try {
      return await this.executeWithTimeout(fn);
    } catch (error) {
      if (attempt < this.maxRetries) {
        const delay = this.retryDelayMs * Math.pow(2, attempt);
        this.logger.warn(
          `Retry attempt ${attempt + 1}/${this.maxRetries} after ${delay}ms: ${error}`,
        );
        await this.sleep(delay);
        return this.retryWithExponentialBackoff(fn, attempt + 1);
      }
      throw error;
    }
  }

  protected async executeWithTimeout<T>(fn: () => Promise<T>): Promise<T> {
    return Promise.race([
      fn(),
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error('Request timeout')), this.timeoutMs),
      ),
    ]);
  }

  protected sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  protected getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    const { type, token, apiKey, username, password } = this.config.authConfig;

    switch (type) {
      case 'bearer_token':
        headers['Authorization'] = `Bearer ${token}`;
        break;
      case 'api_key':
        headers['X-API-Key'] = apiKey;
        break;
      case 'basic':
        const credentials = Buffer.from(`${username}:${password}`).toString('base64');
        headers['Authorization'] = `Basic ${credentials}`;
        break;
    }

    return headers;
  }
}

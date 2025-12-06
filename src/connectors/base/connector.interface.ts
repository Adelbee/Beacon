export interface AuthConfig {
  type?: 'oauth' | 'api_key' | 'bearer_token' | 'basic';
  [key: string]: any;
}

export interface SchemaMapping {
  [sourceField: string]: {
    targetField: string;
    type: 'string' | 'number' | 'date' | 'boolean';
    transform?: (value: any) => any;
  };
}

export interface PaginationConfig {
  limit?: number;
  offset?: number;
  cursorField?: string;
}

export interface ConnectorConfig {
  name: string;
  type: string;
  authConfig: AuthConfig;
  schemaMapping: SchemaMapping;
  syncConfig?: {
    priority?: number; // 1-10, higher priority syncs run first
    maxRetries?: number;
    retryDelayMs?: number;
    timeoutMs?: number;
    pageSize?: number;
  };
}

export interface SyncResult {
  success: boolean;
  recordsIngested: number;
  durationMs: number;
  error?: string;
  metadata?: Record<string, any>;
}

export interface NormalizedMetric {
  metricType: string;
  timestamp: Date;
  value: number;
  dimensions?: Record<string, any>;
  sourceId?: string;
  metadata?: Record<string, any>;
}

export interface IConnector {
  // Configuration and initialization
  init(config: ConnectorConfig): Promise<void>;
  
  // Authentication
  authenticate(): Promise<void>;
  
  // Data fetching
  fetchMetrics(startDate: Date, endDate: Date): Promise<NormalizedMetric[]>;
  
  // Health check
  healthCheck(): Promise<boolean>;
  
  // Get supported metrics
  getSupportedMetrics(): string[];
  
  // Validate config
  validateConfig(config: ConnectorConfig): Promise<{ valid: boolean; errors?: string[] }>;
}

export interface ImageInput {
  id: string;
  url: string;
  context: string;
  description?: string;
}

export type ValidationStatus = 'pending' | 'valid' | 'replaced' | 'failed' | 'skipped';

export interface ImageResult {
  id: string;
  originalUrl: string;
  status: ValidationStatus;
  newUrl?: string;
  statusCode?: number;
  error?: string;
  searchQuery?: string;
  timestamp: string;
  contentType?: string;
}

export interface AppConfig {
  googleApiKey: string;
  searchEngineId: string;
  concurrency: number;
  timeout: number; // ms
  retryAttempts: number;
  validateReplacements: boolean;
}

export interface ProcessingStats {
  total: number;
  processed: number;
  valid: number;
  replaced: number;
  failed: number;
  pending: number;
}
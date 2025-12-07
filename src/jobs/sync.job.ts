export interface SyncJobData {
  dataSourceId: string;
  startDate: Date;
  endDate: Date;
  priority?: number;
}

export interface SyncJobResult {
  success: boolean;
  syncRunId: string;
  recordsIngested: number;
  durationMs: number;
  error?: string;
}

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SyncRun } from '../entities/sync-run.entity';

export interface SyncMetrics {
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  averageDurationMs: number;
  averageRecordsIngested: number;
  totalRecordsIngested: number;
  errorRate: number;
  lastSyncTime: Date | null;
}

@Injectable()
export class TelemetryService {
  private logger = new Logger('TelemetryService');

  constructor(
    @InjectRepository(SyncRun)
    private syncRunRepository: Repository<SyncRun>,
  ) {}

  async getSyncMetrics(dataSourceId?: string): Promise<SyncMetrics> {
    const query = this.syncRunRepository.createQueryBuilder('sync_run');

    if (dataSourceId) {
      query.where('sync_run.dataSourceId = :dataSourceId', { dataSourceId });
    }

    const syncRuns = await query.getMany();

    if (syncRuns.length === 0) {
      return {
        totalSyncs: 0,
        successfulSyncs: 0,
        failedSyncs: 0,
        averageDurationMs: 0,
        averageRecordsIngested: 0,
        totalRecordsIngested: 0,
        errorRate: 0,
        lastSyncTime: null,
      };
    }

    const successfulSyncs = syncRuns.filter((s) => s.status === 'success');
    const failedSyncs = syncRuns.filter((s) => s.status === 'error');
    const totalRecordsIngested = successfulSyncs.reduce((sum, s) => sum + s.recordsIngested, 0);
    const averageDurationMs =
      successfulSyncs.length > 0
        ? successfulSyncs.reduce((sum, s) => sum + (s.durationMs || 0), 0) / successfulSyncs.length
        : 0;

    return {
      totalSyncs: syncRuns.length,
      successfulSyncs: successfulSyncs.length,
      failedSyncs: failedSyncs.length,
      averageDurationMs: Math.round(averageDurationMs),
      averageRecordsIngested:
        successfulSyncs.length > 0 ? Math.round(totalRecordsIngested / successfulSyncs.length) : 0,
      totalRecordsIngested,
      errorRate: Number(((failedSyncs.length / syncRuns.length) * 100).toFixed(2)),
      lastSyncTime: (syncRuns[0]?.completedAt || syncRuns[0]?.startedAt) ?? null,
    };
  }

  async recordMetric(label: string, value: number, dimensions?: Record<string, any>) {
    this.logger.debug(`Metric ${label}: ${value}`, { dimensions });
  }

  async recordError(dataSourceId: string, error: Error, context?: Record<string, any>) {
    this.logger.error(`Error in sync for ${dataSourceId}: ${error.message}`, {
      stack: error.stack,
      ...context,
    });
  }
}

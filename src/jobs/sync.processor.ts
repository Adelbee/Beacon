import { Process, Processor } from '@nestjs/bull';
import { Inject, Logger } from '@nestjs/common';
import { Job } from 'bull';
import { SyncJobData, SyncJobResult } from './sync.job';
import { SyncService } from '../services/sync.service';

@Processor('connector-sync')
export class SyncProcessor {
  private logger = new Logger('SyncProcessor');

  constructor(@Inject(SyncService) private syncService: SyncService) {}

  @Process({
    name: 'sync-data-source',
    concurrency: 5,
  })
  async processSyncJob(job: Job<SyncJobData>): Promise<SyncJobResult> {
    this.logger.log(`Processing sync job for data source ${job.data.dataSourceId}`);
    const startTime = Date.now();

    try {
      const result = await this.syncService.syncDataSource(
        job.data.dataSourceId,
        job.data.startDate,
        job.data.endDate,
      );

      const durationMs = Date.now() - startTime;
      this.logger.log(
        `Sync job completed for data source ${job.data.dataSourceId} in ${durationMs}ms`,
      );

      return {
        success: true,
        syncRunId: result.syncRunId,
        recordsIngested: result.recordsIngested,
        durationMs,
      };
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Sync job failed for data source ${job.data.dataSourceId}: ${errorMessage}`,
      );

      throw {
        success: false,
        syncRunId: '',
        recordsIngested: 0,
        durationMs,
        error: errorMessage,
      };
    }
  }
}

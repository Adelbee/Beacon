import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DataSource } from '../entities/data-source.entity';
import { SyncRun } from '../entities/sync-run.entity';
import { Metric } from '../entities/metric.entity';
import { ConnectorFactory } from '../connectors/factory/connector.factory';
import { NormalizedMetric } from '../connectors/base/connector.interface';

export interface SyncResult {
  syncRunId: string;
  recordsIngested: number;
}

@Injectable()
export class SyncService {
  private logger = new Logger('SyncService');

  constructor(
    @InjectRepository(DataSource)
    private dataSourceRepository: Repository<DataSource>,
    @InjectRepository(SyncRun)
    private syncRunRepository: Repository<SyncRun>,
    @InjectRepository(Metric)
    private metricRepository: Repository<Metric>,
    private connectorFactory: ConnectorFactory,
  ) {}

  async syncDataSource(
    dataSourceId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<SyncResult> {
    const dataSource = await this.dataSourceRepository.findOne({
      where: { id: dataSourceId },
    });

    if (!dataSource) {
      throw new Error(`Data source ${dataSourceId} not found`);
    }

    // Create sync run record
    const syncRun = this.syncRunRepository.create({
      dataSourceId,
      status: 'running',
      startedAt: new Date(),
      logs: [],
    });
    await this.syncRunRepository.save(syncRun);

    try {
      const connector = await this.connectorFactory.createConnector(dataSource.type);

      // Initialize with data source config
      await connector.init({
        name: dataSource.name,
        type: dataSource.type,
        authConfig: dataSource.authConfig,
        schemaMapping: dataSource.schemaMapping,
        syncConfig: dataSource.syncConfig,
      });

      // Fetch metrics
      const metrics = await connector.fetchMetrics(startDate, endDate);

      // Save metrics to database
      const savedMetrics: Metric[] = [];
      for (const normalizedMetric of metrics) {
        const metric = this.metricRepository.create({
          dataSourceId,
          metricType: normalizedMetric.metricType,
          timestamp: normalizedMetric.timestamp,
          value: normalizedMetric.value,
          dimensions: normalizedMetric.dimensions,
          sourceId: normalizedMetric.sourceId,
          metadata: normalizedMetric.metadata,
        });
        savedMetrics.push(await this.metricRepository.save(metric));
      }

      // Update sync run with success
      syncRun.status = 'success';
      syncRun.completedAt = new Date();
      syncRun.durationMs = syncRun.startedAt
        ? syncRun.completedAt.getTime() - syncRun.startedAt.getTime()
        : 0;
      syncRun.recordsIngested = savedMetrics.length;
      syncRun.logs?.push({
        timestamp: new Date(),
        level: 'info',
        message: `Successfully ingested ${savedMetrics.length} metrics`,
      });

      await this.syncRunRepository.save(syncRun);

      // Update data source status
      dataSource.status = 'active';
      dataSource.metadata = {
        ...(dataSource.metadata || {}),
        lastSyncAt: new Date(),
        lastSyncStatus: 'success',
      };
      await this.dataSourceRepository.save(dataSource);

      this.logger.log(
        `Successfully synced ${dataSourceId} with ${savedMetrics.length} metrics in ${syncRun.durationMs}ms`,
      );

      return {
        syncRunId: syncRun.id,
        recordsIngested: savedMetrics.length,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to sync ${dataSourceId}: ${errorMessage}`);

      syncRun.status = 'error';
      syncRun.completedAt = new Date();
      syncRun.durationMs = syncRun.startedAt ? syncRun.completedAt.getTime() - syncRun.startedAt.getTime() : 0;
      syncRun.error = errorMessage;
      syncRun.retryCount = (syncRun.retryCount || 0) + 1;
      if (!syncRun.logs) syncRun.logs = [];
      syncRun.logs.push({
        timestamp: new Date(),
        level: 'error',
        message: errorMessage,
      });

      await this.syncRunRepository.save(syncRun);

      // Update data source status
      dataSource.status = 'error';
      dataSource.metadata = {
        ...(dataSource.metadata || {}),
        lastSyncAt: new Date(),
        lastSyncStatus: 'error',
        lastSyncError: errorMessage,
      };
      await this.dataSourceRepository.save(dataSource);

      throw error;
    }
  }

  async getSyncRuns(dataSourceId: string, limit: number = 50): Promise<SyncRun[]> {
    return this.syncRunRepository.find({
      where: { dataSourceId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async getSyncRunById(syncRunId: string): Promise<SyncRun> {
    const syncRun = await this.syncRunRepository.findOne({
      where: { id: syncRunId },
      relations: ['dataSource'],
    });
    if (!syncRun) {
      throw new Error(`Sync run ${syncRunId} not found`);
    }
    return syncRun;
  }

  async getMetrics(
    dataSourceId: string,
    metricType?: string,
    startDate?: Date,
    endDate?: Date,
    limit: number = 1000,
  ): Promise<Metric[]> {
    const query = this.metricRepository.createQueryBuilder('metric');

    query.where('metric.dataSourceId = :dataSourceId', { dataSourceId });

    if (metricType) {
      query.andWhere('metric.metricType = :metricType', { metricType });
    }

    if (startDate) {
      query.andWhere('metric.timestamp >= :startDate', { startDate });
    }

    if (endDate) {
      query.andWhere('metric.timestamp <= :endDate', { endDate });
    }

    return query.orderBy('metric.timestamp', 'DESC').limit(limit).getMany();
  }
}

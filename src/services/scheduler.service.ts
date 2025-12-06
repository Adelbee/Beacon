import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DataSource } from '../entities/data-source.entity';

@Injectable()
export class SchedulerService implements OnModuleInit {
  private logger = new Logger('SchedulerService');

  constructor(
    @InjectQueue('connector-sync') private syncQueue: Queue,
    @InjectRepository(DataSource)
    private dataSourceRepository: Repository<DataSource>,
  ) {}

  onModuleInit() {
    this.logger.log('Scheduler service initialized');
  }

  // Run hourly sync for active data sources
  @Cron(CronExpression.EVERY_HOUR)
  async hourlySync() {
    this.logger.debug('Running hourly sync job');
    const dataSources = await this.dataSourceRepository.find({
      where: { status: 'active' },
    });

    for (const dataSource of dataSources) {
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - 60 * 60 * 1000); // Last hour

      await this.syncQueue.add(
        'sync-data-source',
        {
          dataSourceId: dataSource.id,
          startDate,
          endDate,
          priority: dataSource.syncConfig?.priority || 5,
        },
        {
          priority: dataSource.syncConfig?.priority || 5,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      );

      this.logger.log(`Queued hourly sync for data source ${dataSource.id}`);
    }
  }

  // Run daily sync for active data sources
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async dailySync() {
    this.logger.debug('Running daily sync job');
    const dataSources = await this.dataSourceRepository.find({
      where: { status: 'active' },
    });

    for (const dataSource of dataSources) {
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - 24 * 60 * 60 * 1000); // Last 24 hours

      await this.syncQueue.add(
        'sync-data-source',
        {
          dataSourceId: dataSource.id,
          startDate,
          endDate,
          priority: dataSource.syncConfig?.priority || 5,
        },
        {
          priority: dataSource.syncConfig?.priority || 5,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      );

      this.logger.log(`Queued daily sync for data source ${dataSource.id}`);
    }
  }
}

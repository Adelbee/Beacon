import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { ScheduleModule } from '@nestjs/schedule';
import { DataSource as TypeOrmDataSource } from 'typeorm';
import { DataSource } from './entities/data-source.entity';
import { SyncRun } from './entities/sync-run.entity';
import { Metric } from './entities/metric.entity';
import { DataSourceService } from './services/data-source.service';
import { SyncService } from './services/sync.service';
import { TelemetryService } from './services/telemetry.service';
import { DataSourceController } from './controllers/data-source.controller';
import { SyncController } from './controllers/sync.controller';
import { HealthController } from './controllers/health.controller';
import { TelemetryController } from './controllers/telemetry.controller';
import { SyncProcessor } from './jobs/sync.processor';
import { ConnectorFactory } from './connectors/factory/connector.factory';
import { StripeConnector } from './connectors/stripe/stripe.connector';
import { GoogleAnalyticsConnector } from './connectors/google-analytics/google-analytics.connector';
import { SalesforceConnector } from './connectors/salesforce/salesforce.connector';
import { RestConnector } from './connectors/rest/rest.connector';
import { SchedulerService } from './services/scheduler.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'connector_framework',
      entities: [DataSource, SyncRun, Metric],
      synchronize: true,
      logging: process.env.NODE_ENV === 'development',
    }),
    TypeOrmModule.forFeature([DataSource, SyncRun, Metric]),
    BullModule.forRoot({
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD,
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    }),
    BullModule.registerQueue({
      name: 'connector-sync',
    }),
  ],
  controllers: [DataSourceController, SyncController, HealthController, TelemetryController],
  providers: [
    DataSourceService,
    SyncService,
    TelemetryService,
    SchedulerService,
    SyncProcessor,
    ConnectorFactory,
    StripeConnector,
    GoogleAnalyticsConnector,
    SalesforceConnector,
    RestConnector,
  ],
})
export class AppModule {}

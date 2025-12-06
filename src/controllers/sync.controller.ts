import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  BadRequestException,
  NotFoundException,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { SyncService } from '../services/sync.service';
import { SyncRequestDto } from '../dto/sync-request.dto';
import { Queue } from 'bull';
import { InjectQueue } from '@nestjs/bull';

@ApiTags('Sync')
@Controller('api/v1/sync')
export class SyncController {
  constructor(
    private syncService: SyncService,
    @InjectQueue('connector-sync') private syncQueue: Queue,
  ) {}

  @Post(':dataSourceId/trigger')
  @ApiOperation({ summary: 'Trigger a manual sync' })
  @ApiResponse({ status: 202, description: 'Sync job queued' })
  @ApiResponse({ status: 404, description: 'Data source not found' })
  async triggerSync(
    @Param('dataSourceId') dataSourceId: string,
    @Body() dto: SyncRequestDto,
  ) {
    try {
      const job = await this.syncQueue.add(
        'sync-data-source',
        {
          dataSourceId,
          startDate: new Date(dto.startDate),
          endDate: new Date(dto.endDate),
          priority: dto.priority ?? 5,
        },
        {
          priority: dto.priority ?? 5,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          removeOnComplete: true,
        },
      );

      return {
        jobId: job.id,
        status: 'queued',
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new BadRequestException(errorMessage);
    }
  }

  @Get(':dataSourceId/runs')
  @ApiOperation({ summary: 'Get sync runs for a data source' })
  @ApiResponse({ status: 200, description: 'List of sync runs' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getSyncRuns(
    @Param('dataSourceId') dataSourceId: string,
    @Query('limit') limit?: number,
  ) {
    return this.syncService.getSyncRuns(dataSourceId, limit ?? 50);
  }

  @Get('runs/:syncRunId')
  @ApiOperation({ summary: 'Get sync run details' })
  @ApiResponse({ status: 200, description: 'Sync run details' })
  @ApiResponse({ status: 404, description: 'Sync run not found' })
  async getSyncRun(@Param('syncRunId') syncRunId: string) {
    try {
      return await this.syncService.getSyncRunById(syncRunId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new NotFoundException(errorMessage);
    }
  }

  @Get(':dataSourceId/metrics')
  @ApiOperation({ summary: 'Get metrics for a data source' })
  @ApiResponse({ status: 200, description: 'List of metrics' })
  @ApiQuery({ name: 'metricType', required: false, type: String })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getMetrics(
    @Param('dataSourceId') dataSourceId: string,
    @Query('metricType') metricType?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('limit') limit?: number,
  ) {
    try {
      return this.syncService.getMetrics(
        dataSourceId,
        metricType,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined,
        limit ?? 1000,
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new BadRequestException(errorMessage);
    }
  }
}

import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { TelemetryService } from '../services/telemetry.service';

@ApiTags('Telemetry')
@Controller('api/v1/telemetry')
export class TelemetryController {
  constructor(private telemetryService: TelemetryService) {}

  @Get('metrics')
  @ApiOperation({ summary: 'Get sync metrics and statistics' })
  @ApiResponse({ status: 200, description: 'Sync metrics' })
  @ApiQuery({ name: 'dataSourceId', required: false, type: String })
  async getMetrics(@Query('dataSourceId') dataSourceId?: string) {
    return this.telemetryService.getSyncMetrics(dataSourceId);
  }
}

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { DataSourceService } from '../services/data-source.service';
import { CreateDataSourceDto } from '../dto/create-data-source.dto';
import { UpdateDataSourceDto } from '../dto/update-data-source.dto';

@ApiTags('Data Sources')
@Controller('api/v1/data-sources')
export class DataSourceController {
  constructor(private dataSourceService: DataSourceService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new data source' })
  @ApiResponse({ status: 201, description: 'Data source created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid data source configuration' })
  async create(@Body() dto: CreateDataSourceDto) {
    try {
      return await this.dataSourceService.create(dto);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new BadRequestException(errorMessage);
    }
  }

  @Get()
  @ApiOperation({ summary: 'List all data sources' })
  @ApiResponse({ status: 200, description: 'List of data sources' })
  async findAll() {
    return this.dataSourceService.findAll();
  }

  @Get('/supported-connectors')
  @ApiOperation({ summary: 'Get supported connector types' })
  @ApiResponse({ status: 200, description: 'List of supported connectors' })
  async getSupportedConnectors() {
    return this.dataSourceService.getSupportedConnectors();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get data source by ID' })
  @ApiResponse({ status: 200, description: 'Data source found' })
  @ApiResponse({ status: 404, description: 'Data source not found' })
  async findById(@Param('id') id: string) {
    try {
      return await this.dataSourceService.findById(id);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new NotFoundException(errorMessage);
    }
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update data source' })
  @ApiResponse({ status: 200, description: 'Data source updated' })
  @ApiResponse({ status: 404, description: 'Data source not found' })
  async update(@Param('id') id: string, @Body() dto: UpdateDataSourceDto) {
    try {
      return await this.dataSourceService.update(id, dto);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (errorMessage.includes('not found')) {
        throw new NotFoundException(errorMessage);
      }
      throw new BadRequestException(errorMessage);
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete data source' })
  @ApiResponse({ status: 200, description: 'Data source deleted' })
  @ApiResponse({ status: 404, description: 'Data source not found' })
  async delete(@Param('id') id: string) {
    try {
      await this.dataSourceService.delete(id);
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new NotFoundException(errorMessage);
    }
  }

  @Post(':id/test-connection')
  @ApiOperation({ summary: 'Test data source connection' })
  @ApiResponse({ status: 200, description: 'Connection test completed' })
  @ApiResponse({ status: 400, description: 'Connection failed' })
  async testConnection(@Param('id') id: string) {
    try {
      const isHealthy = await this.dataSourceService.testConnection(id);
      return { healthy: isHealthy };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new BadRequestException(errorMessage);
    }
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DataSource } from '../entities/data-source.entity';
import { CreateDataSourceDto } from '../dto/create-data-source.dto';
import { UpdateDataSourceDto } from '../dto/update-data-source.dto';
import { ConnectorFactory } from '../connectors/factory/connector.factory';

@Injectable()
export class DataSourceService {
  private logger = new Logger('DataSourceService');

  constructor(
    @InjectRepository(DataSource)
    private dataSourceRepository: Repository<DataSource>,
    private connectorFactory: ConnectorFactory,
  ) {}

  async create(dto: CreateDataSourceDto): Promise<DataSource> {
    // Validate connector config
    const connector = await this.connectorFactory.createConnector(dto.type);
    const validation = await connector.validateConfig({
      name: dto.name,
      type: dto.type,
      authConfig: dto.authConfig,
      schemaMapping: dto.schemaMapping,
      syncConfig: dto.syncConfig,
    });

    if (!validation.valid) {
      throw new Error(`Invalid connector config: ${validation.errors?.join(', ')}`);
    }

    const dataSource = this.dataSourceRepository.create({
      name: dto.name,
      type: dto.type,
      status: 'active',
      authConfig: dto.authConfig,
      schemaMapping: dto.schemaMapping,
      syncConfig: dto.syncConfig,
      metadata: {
        createdBy: dto.userId,
      },
    });

    return this.dataSourceRepository.save(dataSource);
  }

  async findAll(): Promise<DataSource[]> {
    return this.dataSourceRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findById(id: string): Promise<DataSource> {
    const dataSource = await this.dataSourceRepository.findOne({
      where: { id },
      relations: ['syncRuns', 'metrics'],
    });

    if (!dataSource) {
      throw new Error(`Data source ${id} not found`);
    }

    return dataSource;
  }

  async update(id: string, dto: UpdateDataSourceDto): Promise<DataSource> {
    const dataSource = await this.findById(id);

    // If updating auth or schema config, validate
    if (dto.authConfig || dto.schemaMapping) {
      const connector = await this.connectorFactory.createConnector(dataSource.type);
      const validation = await connector.validateConfig({
        name: dataSource.name,
        type: dataSource.type,
        authConfig: dto.authConfig || dataSource.authConfig,
        schemaMapping: dto.schemaMapping || dataSource.schemaMapping,
        syncConfig: dto.syncConfig || dataSource.syncConfig,
      });

      if (!validation.valid) {
        throw new Error(`Invalid connector config: ${validation.errors?.join(', ')}`);
      }
    }

    Object.assign(dataSource, dto);
    return this.dataSourceRepository.save(dataSource);
  }

  async delete(id: string): Promise<void> {
    const dataSource = await this.findById(id);
    await this.dataSourceRepository.remove(dataSource);
  }

  async testConnection(id: string): Promise<boolean> {
    const dataSource = await this.findById(id);
    const connector = await this.connectorFactory.createConnector(dataSource.type);

    await connector.init({
      name: dataSource.name,
      type: dataSource.type,
      authConfig: dataSource.authConfig,
      schemaMapping: dataSource.schemaMapping,
      syncConfig: dataSource.syncConfig,
    });

    return connector.healthCheck();
  }

  async getSupportedConnectors(): Promise<Array<{ type: string; metrics: string[] }>> {
    const connectorTypes = ['stripe', 'google_analytics', 'salesforce', 'rest'];
    const supported = [];

    for (const type of connectorTypes) {
      try {
        const connector = await this.connectorFactory.createConnector(type);
        supported.push({
          type,
          metrics: connector.getSupportedMetrics(),
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        this.logger.warn(`Failed to load connector ${type}: ${errorMessage}`);
      }
    }

    return supported;
  }
}

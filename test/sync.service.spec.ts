import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SyncService } from '../src/services/sync.service';
import { DataSource } from '../src/entities/data-source.entity';
import { SyncRun } from '../src/entities/sync-run.entity';
import { Metric } from '../src/entities/metric.entity';
import { ConnectorFactory } from '../src/connectors/factory/connector.factory';

describe('SyncService', () => {
  let service: SyncService;
  let mockDataSourceRepository: any;
  let mockSyncRunRepository: any;
  let mockMetricRepository: any;
  let mockConnectorFactory: any;

  beforeEach(async () => {
    mockDataSourceRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
    };

    mockSyncRunRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
    };

    mockMetricRepository = {
      create: jest.fn(),
      save: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    mockConnectorFactory = {
      createConnector: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SyncService,
        {
          provide: getRepositoryToken(DataSource),
          useValue: mockDataSourceRepository,
        },
        {
          provide: getRepositoryToken(SyncRun),
          useValue: mockSyncRunRepository,
        },
        {
          provide: getRepositoryToken(Metric),
          useValue: mockMetricRepository,
        },
        {
          provide: ConnectorFactory,
          useValue: mockConnectorFactory,
        },
      ],
    }).compile();

    service = module.get<SyncService>(SyncService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('syncDataSource', () => {
    it('should successfully sync a data source', async () => {
      const dataSourceId = 'test-id';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      const mockDataSource = {
        id: dataSourceId,
        name: 'test',
        type: 'stripe',
        status: 'active',
        authConfig: { apiKey: 'test' },
        schemaMapping: {},
        syncConfig: {},
      };

      const mockConnector = {
        init: jest.fn(),
        fetchMetrics: jest.fn().mockResolvedValue([
          {
            metricType: 'revenue',
            timestamp: new Date(),
            value: 100,
            sourceId: '1',
          },
        ]),
      };

      mockDataSourceRepository.findOne.mockResolvedValue(mockDataSource);
      mockConnectorFactory.createConnector.mockResolvedValue(mockConnector);

      const mockSyncRun = {
        id: 'sync-run-id',
        status: 'running',
        logs: [],
        startedAt: new Date(),
      };

      mockSyncRunRepository.create.mockReturnValue(mockSyncRun);
      mockSyncRunRepository.save.mockResolvedValue({ ...mockSyncRun, id: 'sync-run-id' });

      const mockMetric = {
        id: 'metric-id',
        dataSourceId,
        metricType: 'revenue',
      };

      mockMetricRepository.create.mockReturnValue(mockMetric);
      mockMetricRepository.save.mockResolvedValue(mockMetric);

      const result = await service.syncDataSource(dataSourceId, startDate, endDate);

      expect(result.syncRunId).toBe('sync-run-id');
      expect(result.recordsIngested).toBe(1);
      expect(mockConnector.init).toHaveBeenCalled();
      expect(mockConnector.fetchMetrics).toHaveBeenCalled();
    });

    it('should handle errors during sync', async () => {
      const dataSourceId = 'test-id';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      const mockDataSource = {
        id: dataSourceId,
        name: 'test',
        type: 'stripe',
        status: 'active',
        authConfig: { apiKey: 'test' },
        schemaMapping: {},
        syncConfig: {},
      };

      const mockConnector = {
        init: jest.fn().mockRejectedValue(new Error('Auth failed')),
      };

      mockDataSourceRepository.findOne.mockResolvedValue(mockDataSource);
      mockConnectorFactory.createConnector.mockResolvedValue(mockConnector);

      const mockSyncRun = {
        id: 'sync-run-id',
        status: 'error',
        logs: [],
        startedAt: new Date(),
      };

      mockSyncRunRepository.create.mockReturnValue(mockSyncRun);
      mockSyncRunRepository.save.mockResolvedValue(mockSyncRun);

      await expect(service.syncDataSource(dataSourceId, startDate, endDate)).rejects.toThrow(
        'Auth failed',
      );

      expect(mockSyncRun.status).toBe('error');
    });

    it('should throw error if data source not found', async () => {
      mockDataSourceRepository.findOne.mockResolvedValue(null);

      await expect(
        service.syncDataSource('non-existent', new Date(), new Date()),
      ).rejects.toThrow('Data source non-existent not found');
    });
  });

  describe('getSyncRuns', () => {
    it('should return sync runs for a data source', async () => {
      const dataSourceId = 'test-id';
      const mockSyncRuns = [
        {
          id: 'run-1',
          dataSourceId,
          status: 'success',
          recordsIngested: 100,
        },
      ];

      mockSyncRunRepository.find.mockResolvedValue(mockSyncRuns);

      const result = await service.getSyncRuns(dataSourceId);

      expect(result).toEqual(mockSyncRuns);
      expect(mockSyncRunRepository.find).toHaveBeenCalledWith({
        where: { dataSourceId },
        order: { createdAt: 'DESC' },
        take: 50,
      });
    });
  });

  describe('getMetrics', () => {
    it('should return metrics for a data source', async () => {
      const dataSourceId = 'test-id';
      const mockMetrics = [
        {
          id: 'metric-1',
          dataSourceId,
          metricType: 'revenue',
          value: 100,
          timestamp: new Date(),
        },
      ];

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockMetrics),
      };

      mockMetricRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.getMetrics(dataSourceId, 'revenue');

      expect(result).toEqual(mockMetrics);
      expect(mockQueryBuilder.where).toHaveBeenCalled();
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
    });
  });
});

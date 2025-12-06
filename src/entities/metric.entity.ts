import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { DataSource } from './data-source.entity';

@Entity('metrics')
@Index(['dataSourceId', 'timestamp'])
@Index(['dataSourceId', 'metricType'])
export class Metric {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  dataSourceId!: string;

  @Column()
  metricType!: string; // 'revenue', 'transactions', 'pageviews', 'conversions', 'pipeline_value', etc.

  @Column()
  timestamp!: Date;

  @Column('numeric')
  value!: number;

  @Column('jsonb', { nullable: true })
  dimensions?: Record<string, any>; // Additional dimensions like 'region', 'product_id', etc.

  @Column('jsonb', { nullable: true })
  metadata?: Record<string, any>; // Raw source data, transformation history, etc.

  @Column({ nullable: true })
  sourceId?: string; // ID from the source system for audit trail

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => DataSource, (dataSource) => dataSource.metrics)
  @JoinColumn({ name: 'dataSourceId' })
  dataSource!: DataSource;
}

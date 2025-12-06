import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { SyncRun } from './sync-run.entity';
import { Metric } from './metric.entity';

@Entity('data_sources')
export class DataSource {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column()
  type!: string; // 'stripe', 'google_analytics', 'salesforce', 'rest'

  @Column()
  status!: string; // 'active', 'inactive', 'error'

  @Column('jsonb')
  authConfig!: Record<string, any>; // OAuth tokens, API keys, etc.

  @Column('jsonb')
  schemaMapping!: Record<string, any>; // Maps source fields to standard metric fields

  @Column('jsonb', { nullable: true })
  syncConfig?: Record<string, any>; // Sync scheduling, pagination settings, etc.

  @Column('jsonb', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => SyncRun, (syncRun) => syncRun.dataSource)
  syncRuns?: SyncRun[];

  @OneToMany(() => Metric, (metric) => metric.dataSource)
  metrics?: Metric[];
}

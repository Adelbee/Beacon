import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { DataSource } from './data-source.entity';

@Entity('sync_runs')
export class SyncRun {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  dataSourceId!: string;

  @Column()
  status!: string; // 'pending', 'running', 'success', 'error'

  @Column({ nullable: true })
  error?: string;

  @Column({ default: 0 })
  recordsIngested!: number;

  @Column({ nullable: true })
  startedAt?: Date;

  @Column({ nullable: true })
  completedAt?: Date;

  @Column('jsonb', { nullable: true })
  logs?: Array<{
    timestamp: Date;
    level: 'info' | 'warn' | 'error';
    message: string;
  }>;

  @Column({ nullable: true })
  durationMs?: number;

  @Column({ type: 'int', default: 0 })
  retryCount!: number;

  @Column('jsonb', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => DataSource, (dataSource) => dataSource.syncRuns)
  @JoinColumn({ name: 'dataSourceId' })
  dataSource!: DataSource;
}

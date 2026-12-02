import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('logs')
@Index('idx_app_date', ['app', 'createdAt'])
@Index('idx_user', ['userId', 'createdAt'])
@Index('idx_entity', ['app', 'entity', 'entityId'])
export class Log {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id!: string;

  @Column({ type: 'varchar', length: 60 })
  app!: string;

  @Column({ name: 'user_id', type: 'varchar', length: 100, nullable: true })
  userId!: string | null;

  @Column({ name: 'user_label', type: 'varchar', length: 150, nullable: true })
  userLabel!: string | null;

  @Column({ type: 'varchar', length: 100 })
  action!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  entity!: string | null;

  @Column({ name: 'entity_id', type: 'varchar', length: 100, nullable: true })
  entityId!: string | null;

  @Column({ type: 'json', nullable: true })
  details!: Record<string, unknown> | null;

  @CreateDateColumn({
    name: 'created_at',
    type: 'datetime',
    precision: 3,
    default: () => 'CURRENT_TIMESTAMP(3)',
  })
  createdAt!: Date;
}

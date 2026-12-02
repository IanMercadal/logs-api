import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Log } from './log.entity';
import { CreateLogDto } from './dto/create-log.dto';
import { LogFiltersDto } from './dto/log-filters.dto';

@Injectable()
export class LogsService {
  constructor(@InjectRepository(Log) private readonly repo: Repository<Log>) {}

  create(app: string, dto: CreateLogDto) {
    return this.repo.save(this.repo.create({ ...dto, app }));
  }

  // --- Lectura de una app: siempre se filtra por la app de su clave.

  findAllForApp(app: string, filters: LogFiltersDto) {
    const qb = this.repo.createQueryBuilder('l').where('l.app = :app', { app });
    return this.search(qb, filters);
  }

  async findOneForApp(app: string, id: string) {
    const log = await this.repo.findOne({ where: { id, app } });
    if (!log) throw new NotFoundException();
    return log;
  }

  // --- Lectura global: solo para el BackOffice.

  findAllGlobal(filters: LogFiltersDto, app?: string) {
    const qb = this.repo.createQueryBuilder('l');
    if (app) qb.where('l.app = :app', { app });
    return this.search(qb, filters);
  }

  async listApps(): Promise<string[]> {
    const rows = await this.repo
      .createQueryBuilder('l')
      .select('l.app', 'app')
      .distinct(true)
      .orderBy('l.app')
      .getRawMany<{ app: string }>();
    return rows.map((row) => row.app);
  }

  private async search(qb: SelectQueryBuilder<Log>, f: LogFiltersDto) {
    if (f.userId) qb.andWhere('l.userId = :userId', { userId: f.userId });
    if (f.action) {
      // % y _ son comodines de LIKE, y _ es válido en las acciones
      const prefix = f.action.replace(/[\\%_]/g, '\\$&');
      qb.andWhere('l.action LIKE :action', { action: `${prefix}%` });
    }
    if (f.entity) qb.andWhere('l.entity = :entity', { entity: f.entity });
    if (f.entityId)
      qb.andWhere('l.entityId = :entityId', { entityId: f.entityId });
    if (f.from) qb.andWhere('l.createdAt >= :from', { from: f.from });
    if (f.to) qb.andWhere('l.createdAt <= :to', { to: f.to });

    const [items, total] = await qb
      .orderBy('l.createdAt', 'DESC')
      .addOrderBy('l.id', 'DESC')
      .skip((f.page - 1) * f.limit)
      .take(f.limit)
      .getManyAndCount();

    return { items, total, page: f.page, limit: f.limit };
  }
}

import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { LogFiltersDto } from './dto/log-filters.dto';
import { Log } from './log.entity';
import { LogsService } from './logs.service';

describe('LogsService', () => {
  const qb = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
  };
  const repo = { createQueryBuilder: jest.fn(() => qb), findOne: jest.fn() };
  let service: LogsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        LogsService,
        { provide: getRepositoryToken(Log), useValue: repo },
      ],
    }).compile();
    service = module.get(LogsService);
  });

  it('la lista de una app siempre filtra por esa app', async () => {
    await service.findAllForApp('tienda', new LogFiltersDto());
    expect(qb.where).toHaveBeenCalledWith('l.app = :app', { app: 'tienda' });
  });

  it('el detalle de una app filtra por id y por app', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findOneForApp('tienda', '7')).rejects.toThrow(
      NotFoundException,
    );
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: '7', app: 'tienda' },
    });
  });

  it('escapa los comodines de LIKE en action', async () => {
    const filters = Object.assign(new LogFiltersDto(), { action: 'user_%' });
    await service.findAllGlobal(filters);
    expect(qb.andWhere).toHaveBeenCalledWith('l.action LIKE :action', {
      action: 'user\\_\\%%',
    });
  });
});

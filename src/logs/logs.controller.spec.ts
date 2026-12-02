import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { LogFiltersDto } from './dto/log-filters.dto';
import { LogsController } from './logs.controller';
import { LogsService } from './logs.service';

describe('LogsController', () => {
  const service = { findAllForApp: jest.fn(), findOneForApp: jest.fn() };
  let controller: LogsController;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [LogsController],
      providers: [
        { provide: LogsService, useValue: service },
        { provide: ConfigService, useValue: { get: () => 'key:tienda' } },
      ],
    }).compile();
    controller = module.get(LogsController);
  });

  it('pasa la app de la clave al servicio', () => {
    const filters = new LogFiltersDto();
    void controller.findAll('tienda', filters);
    void controller.findOne('tienda', '7');
    expect(service.findAllForApp).toHaveBeenCalledWith('tienda', filters);
    expect(service.findOneForApp).toHaveBeenCalledWith('tienda', '7');
  });
});

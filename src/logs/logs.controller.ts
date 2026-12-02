import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiSecurity } from '@nestjs/swagger';
import { CurrentApp } from '../common/decorators/current-app.decorator';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { LogsService } from './logs.service';
import { LogFiltersDto } from './dto/log-filters.dto';

@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller('logs')
export class LogsController {
  constructor(private readonly logs: LogsService) {}

  @Get()
  findAll(@CurrentApp() app: string, @Query() filters: LogFiltersDto) {
    return this.logs.findAllForApp(app, filters);
  }

  @Get(':id')
  findOne(@CurrentApp() app: string, @Param('id') id: string) {
    return this.logs.findOneForApp(app, id);
  }
}

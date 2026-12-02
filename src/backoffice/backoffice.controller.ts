import { Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { join } from 'node:path';
import { LogsService } from '../logs/logs.service';
import { BasicAuthGuard } from './basic-auth.guard';
import { BackofficeLogFiltersDto } from './dto/backoffice-log-filters.dto';

const root = join(__dirname, 'public');

@ApiExcludeController()
@UseGuards(BasicAuthGuard)
@Controller('backoffice')
export class BackofficeController {
  constructor(private readonly logs: LogsService) {}

  @Get()
  @Header(
    'Content-Security-Policy',
    "default-src 'self'; base-uri 'none'; frame-ancestors 'none'",
  )
  page(@Res() res: Response) {
    res.sendFile('index.html', { root });
  }

  @Get('app.js')
  script(@Res() res: Response) {
    res.sendFile('app.js', { root });
  }

  @Get('styles.css')
  styles(@Res() res: Response) {
    res.sendFile('styles.css', { root });
  }

  @Get('api/apps')
  @Header('Cache-Control', 'no-store')
  apps() {
    return this.logs.listApps();
  }

  @Get('api/logs')
  @Header('Cache-Control', 'no-store')
  findAll(@Query() filters: BackofficeLogFiltersDto) {
    return this.logs.findAllGlobal(filters, filters.app);
  }
}

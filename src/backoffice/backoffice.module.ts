import { Module } from '@nestjs/common';
import { LogsModule } from '../logs/logs.module';
import { BackofficeController } from './backoffice.controller';

@Module({
  imports: [LogsModule],
  controllers: [BackofficeController],
})
export class BackofficeModule {}
